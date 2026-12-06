def build_ielts_response(plan: dict, validation: dict, execution_result: dict) -> str:
    events = plan.get("events") or []
    warnings = plan.get("warnings") or []
    validated_text = "khong trung voi rang buoc gio lam/gio hoc co dinh" if validation.get("valid") else "co xung dot can sua"

    lines = [
        f"Minh da lap ke hoach IELTS gom {len(events)} lich nhap cho tuan toi.",
        f"Ke hoach da duoc kiem tra: {validated_text}.",
        "Vocabulary duoc xep moi ngay; Reading, Writing, Listening, Speaking va Review duoc chia vao cac khung ranh phu hop.",
    ]

    if execution_result.get("mode") == "draft_pending_confirmation":
        lines.append(
            "Hien minh chua tao truc tiep len Google Calendar trong luong production nay; ban co the xem lich nhap va xac nhan truoc khi luu."
        )

    if warnings:
        lines.append("Luu y: " + str(warnings[0].get("message") or warnings[0]))

    return "\n".join(lines)


def build_planner_response(plan: dict, validation: dict, execution_result: dict) -> str:
    events = plan.get("events") or []
    feasibility = plan.get("feasibility") or {}
    goal = plan.get("goal") or "muc tieu nay"
    domain = plan.get("domain") or "work"
    validated_text = "khong co xung dot cung" if validation.get("valid") else "co xung dot can chinh lai"

    lines = [
        f"Minh da lap ban nhap ke hoach cho {goal} ({domain}) gom {len(events)} lich/task.",
        f"Ke hoach da duoc kiem tra: {validated_text}.",
        "Đây là đề xuất theo heuristic, chưa phải lịch tối ưu hoặc xác nhận khả năng hoàn thành.",
    ]

    if feasibility.get("requiredMinutes") and feasibility.get("availableMinutes"):
        lines.append(
            f"Uoc tinh: can {feasibility.get('requiredMinutes')} phut, kha dung khoang {feasibility.get('availableMinutes')} phut."
        )

    if execution_result.get("mode") == "draft_pending_confirmation":
        lines.append(
            "Minh moi tao ban nhap, chua ghi truc tiep vao Calendar/Task. Ban co the xem, sua va xac nhan truoc khi luu."
        )

    warnings = plan.get("warnings") or []
    if warnings:
        lines.extend("Lưu ý: " + str(item.get("message") or item) for item in warnings)

    return "\n".join(lines)
