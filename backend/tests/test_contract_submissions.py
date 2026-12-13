"""Contract submission history — profile + admin read endpoints, and the admin overview."""

import pytest
from app import create_app, db
from app.config import Config
from app.models import (
    Contract,
    ContractSubmission,
    JobDifficulty,
    Language,
    RoleName,
    User,
    UserRole,
)
from flask_jwt_extended import create_access_token


class TestConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"


@pytest.fixture
def app():
    app = create_app(TestConfig)
    with app.app_context():
        db.create_all()
        yield app
        db.session.remove()
        db.drop_all()


def _client_for(app, username, role):
    user = User(username=username, email=f"{username}@example.com", password_hash="x")
    db.session.add(user)
    db.session.flush()
    db.session.add(UserRole(user_id=user.id, role=role))
    db.session.commit()
    client = app.test_client()
    token = create_access_token(identity=str(user.id), additional_claims={"role": role.value})
    client.set_cookie("access_token_cookie", token, path="/api")
    return client, user


def _contract(title, topic):
    c = Contract(
        title=title, description="d", topic=topic, language=Language.python,
        difficulty=JobDifficulty.mid, xp_reward=100, starter_code="s",
        example_solution="e", public_tests="p", hidden_tests="h",
    )
    db.session.add(c)
    db.session.commit()
    return c


def _submit(user, contract, passed, total):
    result = {
        "status": "ok", "error": None, "passed": passed, "total": total,
        "tests": [{"suite": "hidden", "name": f"t{i}", "status": "passed" if i < passed else "failed"} for i in range(total)],
    }
    s = ContractSubmission(
        user_id=user.id, contract_id=contract.id, solution_code=f"# {user.username} {passed}/{total}",
        test_results=result, all_passed=passed == total,
    )
    db.session.add(s)
    db.session.commit()
    return s


@pytest.fixture
def seeded(app):
    player, alice = _client_for(app, "alice", RoleName.user)
    other,  bob   = _client_for(app, "bob", RoleName.user)
    admin,  _     = _client_for(app, "root", RoleName.admin)
    mod,    _     = _client_for(app, "mod", RoleName.moderator)
    bst   = _contract("Binary Search Tree", "BST")
    graph = _contract("Shortest Path", "Graphs")
    subs = {
        "alice_fail": _submit(alice, bst, 2, 4),
        "alice_pass": _submit(alice, bst, 4, 4),
        "alice_graph": _submit(alice, graph, 1, 3),
        "bob_pass":   _submit(bob, graph, 3, 3),
    }
    return {"player": player, "other": other, "admin": admin, "mod": mod,
            "alice": alice, "bob": bob, "subs": subs}


def test_own_history_lists_only_own_submissions_newest_first(seeded):
    data = seeded["player"].get("/api/profile/me/contract-submissions").get_json()
    assert data["total"] == 3
    assert [i["id"] for i in data["items"]] == [
        seeded["subs"]["alice_graph"].id, seeded["subs"]["alice_pass"].id, seeded["subs"]["alice_fail"].id,
    ]
    first = data["items"][0]
    assert first["contract_title"] == "Shortest Path" and first["topic"] == "Graphs"
    assert (first["passed"], first["total"]) == (1, 3)
    assert "solution_code" not in first and "test_results" not in first


def test_own_history_filters(seeded):
    client = seeded["player"]
    assert client.get("/api/profile/me/contract-submissions?all_passed=true").get_json()["total"] == 1
    assert client.get("/api/profile/me/contract-submissions?all_passed=false").get_json()["total"] == 2
    assert client.get("/api/profile/me/contract-submissions?search=graph").get_json()["total"] == 1  # topic match
    assert client.get("/api/profile/me/contract-submissions?search=binary").get_json()["total"] == 2  # title match


def test_own_detail_includes_code_and_results_but_not_others(seeded):
    client = seeded["player"]
    mine = client.get(f"/api/profile/me/contract-submissions/{seeded['subs']['alice_fail'].id}").get_json()
    assert mine["solution_code"] == "# alice 2/4"
    assert mine["test_results"]["passed"] == 2
    resp = client.get(f"/api/profile/me/contract-submissions/{seeded['subs']['bob_pass'].id}")
    assert resp.status_code == 404


def test_public_history_is_metadata_only(seeded, app):
    anon = app.test_client()
    data = anon.get(f"/api/profile/{seeded['alice'].id}/contract-submissions").get_json()
    assert data["total"] == 3
    assert all("solution_code" not in i and "test_results" not in i for i in data["items"])
    assert anon.get("/api/profile/99999/contract-submissions").status_code == 404


def test_admin_listing_spans_users_and_filters(seeded):
    admin = seeded["admin"]
    assert admin.get("/api/admin/contract-submissions").get_json()["total"] == 4
    assert admin.get("/api/admin/contract-submissions?search=bob").get_json()["total"] == 1  # username match
    assert admin.get(f"/api/admin/contract-submissions?user_id={seeded['alice'].id}").get_json()["total"] == 3
    assert admin.get("/api/admin/contract-submissions?all_passed=true").get_json()["total"] == 2


def test_staff_detail_and_role_gating(seeded):
    sid = seeded["subs"]["bob_pass"].id
    for staff in (seeded["admin"], seeded["mod"]):
        detail = staff.get(f"/api/admin/contract-submissions/{sid}").get_json()
        assert detail["username"] == "bob" and detail["solution_code"] == "# bob 3/3"
    assert seeded["player"].get("/api/admin/contract-submissions").status_code == 403
    assert seeded["player"].get(f"/api/admin/contract-submissions/{sid}").status_code == 403
    assert seeded["admin"].get("/api/admin/contract-submissions/99999").status_code == 404


def test_overview_is_admin_only_and_counts(seeded):
    assert seeded["mod"].get("/api/admin/overview").status_code == 403
    data = seeded["admin"].get("/api/admin/overview").get_json()
    assert data["users"]["total"] == 4
    assert data["content"] == {"jobs": 0, "contracts": 2}
    cs = data["contract_submissions"]
    assert (cs["total"], cs["passed"], cs["pass_rate"], cs["last_7_days"]) == (4, 2, 50, 4)
    assert data["job_submissions"]["pass_rate"] is None
    assert len(data["recent_activity"]) == 4
    assert {a["kind"] for a in data["recent_activity"]} == {"contract"}
