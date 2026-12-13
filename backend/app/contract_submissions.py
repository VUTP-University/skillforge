"""
Read-side queries for Contract submission history.

Shared by the profile routes (a user's own history, public metadata on other
profiles) and the admin routes (every user's history, full detail for staff).
Submissions are written by `routes/contracts.py::submit_contract`; the stored
`test_results` are already sanitised there (hidden-suite entries carry no
message/stdout), so returning them to the owning user or staff is safe.
"""

from app import db
from app.models import Contract, ContractSubmission, User, to_utc_iso


def build_contract_submission_query(user_id=None, search=None, all_passed=None, search_users=False):
    """
    Base query yielding (ContractSubmission, Contract, User) rows, newest first.

    `search` matches contract title or topic — plus username when
    `search_users` is set (the admin-wide listing).
    """
    query = (
        db.session.query(ContractSubmission, Contract, User)
        .join(Contract, ContractSubmission.contract_id == Contract.id)
        .join(User, ContractSubmission.user_id == User.id)
        .order_by(ContractSubmission.submitted_at.desc(), ContractSubmission.id.desc())
    )
    if user_id is not None:
        query = query.filter(ContractSubmission.user_id == user_id)
    if search:
        like = f"%{search}%"
        conditions = [Contract.title.ilike(like), Contract.topic.ilike(like)]
        if search_users:
            conditions.append(User.username.ilike(like))
        query = query.filter(db.or_(*conditions))
    if all_passed == "true":
        query = query.filter(ContractSubmission.all_passed.is_(True))
    elif all_passed == "false":
        query = query.filter(ContractSubmission.all_passed.is_(False))
    return query


def paginate(query, page, per_page):
    total = query.count()
    rows  = query.offset((page - 1) * per_page).limit(per_page).all()
    pages = max(1, (total + per_page - 1) // per_page)
    return rows, total, pages


def contract_submission_summary(s, c, u):
    """List-row shape — metadata only, never code or per-test results."""
    results = s.test_results or {}
    return {
        "id":            s.id,
        "user_id":       s.user_id,
        "username":      u.username,
        "contract_id":   s.contract_id,
        "contract_title": c.title,
        "topic":         c.topic,
        "language":      c.language.value,
        "difficulty":    c.difficulty.value,
        "all_passed":    s.all_passed,
        "status":        results.get("status"),
        "passed":        results.get("passed"),
        "total":         results.get("total"),
        "submitted_at":  to_utc_iso(s.submitted_at),
    }


def contract_submission_detail(s, c, u):
    """Full shape — adds the submitted code and the stored per-test report."""
    data = contract_submission_summary(s, c, u)
    data["solution_code"] = s.solution_code
    data["test_results"]  = s.test_results
    return data


def get_contract_submission_row(submission_id, user_id=None):
    """Fetch one (submission, contract, user) row, 404-ing if missing (or not owned)."""
    query = build_contract_submission_query(user_id=user_id).filter(ContractSubmission.id == submission_id)
    return query.first_or_404()
