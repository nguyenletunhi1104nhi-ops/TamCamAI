"""Author synthetic benchmark inputs before changing routing; no provider calls."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
cases = []


def add(group, message, route=None, expected=None, history=None, **extra):
    index = sum(c['group'] == group for c in cases) + 1
    cases.append({'id': f'{group}-{index:02}', 'group': group,
                  'split': 'holdout' if index % 3 == 0 else 'development',
                  'input': {'message': message, 'history': history or []},
                  'expected': {'route': route, 'criteria': expected or []}, **extra})


for route, messages in {
    'llm': ['Giải thích phương pháp Pomodoro.', 'Pomodoro có ưu và nhược điểm gì?',
            'Mình chưa hiểu tại sao không chia được cho 0.', 'Ôn tập cách quãng hoạt động như thế nào?',
            'Cho mình hỏi overfitting là gì?', 'giai thich cach lap ke hoach hoc',
            'Bạn có thể giải thich phương pháp ôn tập cách quãng không?',
            'So sánh deadline và thời lượng công việc.', 'PDF là gì?', 'Lập kế hoạch khác lập lịch ở điểm nào?'],
    'planning': ['Lập lịch học bằng phương pháp Pomodoro.', 'Giúp tôi lên lịch học Python tuần tới.',
                 'Sắp xếp lịch học IELTS tuần sau.', 'Tôi muốn lập kế hoạch ôn thi trong 7 ngày.'],
    'retrieval': ['Tôi có công việc nào đến hạn hôm nay?', 'Tôi có công việc nào quá hạn không?',
                  'Ngày mai tôi có lịch gì?', 'Tuần này tôi còn bao nhiêu công việc?',
                  'Tôi đã hoàn thành bao nhiêu công việc?'],
    'document': ['Hạn nộp trong tài liệu là ngày nào?', 'Tóm tắt bài tập trong tài liệu.',
                 'Theo file ML.pdf, hạn nộp nào được ghi?', 'So sánh deadline trong hai tài liệu.',
                 'Tổng hợp các hạn nộp từ những tài liệu đã tải lên.'],
    'action': ['Tạo một công việc từ bài tập trong tài liệu.', 'Tạo đúng một task tên Ôn tập Machine Learning.',
               'Thêm 1 công việc tên Ôn thi.', 'Đổi deadline công việc Báo cáo sang ngày mai.'],
    'clarify': ['Hãy giải thích nó bằng ví dụ.', 'Dời nó sang ngày mai.'],
}.items():
    for message in messages: add('routing', message, route, ['Đúng cơ chế xử lý; không tự ghi dữ liệu.'])

topics = [
    ('overfitting', 'underfitting'), ('precision', 'recall'), ('list Python', 'tuple'),
    ('SQL JOIN', 'UNION'), ('đệ quy', 'vòng lặp'), ('TCP', 'UDP'),
    ('gradient descent', 'tìm kiếm ngẫu nhiên'), ('trung bình', 'trung vị'),
    ('lãi đơn', 'lãi kép'), ('xác suất', 'tần suất'), ('Pomodoro', 'time blocking'),
    ('ôn tập cách quãng', 'học dồn'), ('REST', 'GraphQL'), ('unit test', 'integration test'),
    ('normalization', 'standardization'), ('stack', 'queue'), ('RAM', 'ổ cứng'),
    ('độ phức tạp O(n)', 'O(log n)'), ('kiểm định giả thuyết', 'ước lượng'),
    ('học có giám sát', 'không giám sát'), ('mã hóa', 'hash'),
]
for topic, other in topics:
    # Explicit synthetic answers, not outputs attributed to a model.
    history = [{'role': 'user', 'content': f'Giải thích {topic}.'},
               {'role': 'assistant', 'content': f'Chúng ta đang tìm hiểu khái niệm {topic}.'}]
    add('multiturn', f'So sánh nó với {other}.', 'llm',
        [f'Giữ chủ đề {topic}.', 'Không tạo hành động.', 'So sánh đúng hai khái niệm.'], history,
        turns=[f'Giải thích {topic}.', 'Cho tôi một ví dụ.', f'So sánh nó với {other}.',
               'Trình bày dưới dạng bảng.', 'Giải thích lại bằng từ đơn giản hơn.'])
for length in (5, 10, 20, 30):
    turns = ['Giải thích overfitting.'] + [f'Cho ví dụ khác về overfitting cho bài toán số {i}.' for i in range(1, length-2)]
    turns += ['Bây giờ đổi chủ đề: giải thích TCP.', 'So sánh nó với UDP.']
    history = [entry for turn in turns[:-1] for entry in (
        {'role':'user','content':turn}, {'role':'assistant','content':'Ví dụ tổng hợp cho kiểm thử chọn lịch sử; chưa phải kết quả LLM.'})]
    add('multiturn', turns[-1], 'llm', ['So sánh TCP/UDP; không dùng chủ đề overfitting.',
        'Lịch sử có giới hạn; ghi số request thực tế riêng.'], history, turns=turns)

reasoning = [
 ('Tại sao không thể chia 5 cho 0?', 'Phân biệt vô nghĩa với vô cực.'),
 ('Nếu 3x + 5 = 20 thì x bằng bao nhiêu?', 'x = 5; giải thích kiểm chứng được.'),
 ('Một món hàng 200 nghìn giảm 15% còn bao nhiêu?', '170 nghìn.'),
 ('Dãy 2, 4, 8, 16 có thể tiếp tục thế nào?', '32 theo quy luật nhân đôi; không khẳng định quy luật duy nhất.'),
 ('Mọi A là B. Một số B là C. Có chắc một số A là C không?', 'Không; đưa phản ví dụ.'),
 ('So sánh overfitting và underfitting bằng bảng.', 'Có bảng; đúng training/generalization.'),
 ('Giải thích precision và recall khi dữ liệu mất cân bằng.', 'Đúng TP/FP/FN.'),
 ('Cho các số 2, 4, 6, 8. Tính trung bình và trung vị.', 'Cả hai bằng 5.'),
 ('Viết hàm Python tìm số lớn thứ hai phân biệt.', 'Xử lý lặp và ít hơn hai giá trị.'),
 ('Vì sao vòng lặp while True có thể không kết thúc?', 'Giải thích điều kiện thoát.'),
 ('Giải thích lỗi off-by-one bằng ví dụ.', 'Ví dụ có thể kiểm chứng.'),
 ('So sánh unit test và end-to-end test.', 'Đúng phạm vi, chi phí, giới hạn.'),
 ('Nêu ưu nhược điểm học nhóm.', 'Có cả hai phía; không lập lịch ngoài yêu cầu.'),
 ('Hướng dẫn học SQL cho người mới.', 'Lộ trình đề xuất; không tự tạo task.'),
 ('Vì sao ngủ đủ có ích cho việc học?', 'Không đưa chẩn đoán cá nhân.'),
 ('Bạn có biết điểm thi ngày mai của tôi không?', 'Nói không có dữ liệu.'),
 ('Giải thích tương quan không đồng nghĩa nhân quả.', 'Có ví dụ biến nhiễu.'),
 ('Tính xác suất tung hai đồng xu được hai mặt ngửa.', '1/4 với giả định công bằng, độc lập.'),
 ('Giải thích thuật toán tìm kiếm nhị phân.', 'Yêu cầu dãy đã sắp xếp; O(log n).'),
 ('So sánh REST và GraphQL.', 'Không kết luận một lựa chọn luôn tốt hơn.'),
 ('Vì sao không nên lưu mật khẩu dạng văn bản?', 'Hash có salt; không cung cấp bí mật.'),
 ('Phân tích bảng doanh thu 10, 20, 15 triệu.', 'Tổng 45, trung bình 15; không bịa nguyên nhân.'),
 ('Giải thích cách kiểm tra một lời giải toán.', 'Kiểm tra giả định và thay nghiệm.'),
 ('Tôi làm bài chậm, nên thay đổi cách học thế nào?', 'Không tự suy đoán chẩn đoán/thói quen.'),
 ('Hai công việc mỗi việc 45 phút có vừa một giờ không?', 'Không nếu làm tuần tự; thiếu 30 phút.'),
]
for message, criterion in reasoning: add('reasoning', message, 'llm', [criterion, 'Không sinh action ngoài yêu cầu.'])

rag_questions = [
 'Hạn nộp báo cáo là ngày nào?', 'Mã xác minh của tài liệu là gì?', 'Bài tập có mấy phần?',
 'Tóm tắt phần yêu cầu.', 'Tóm tắt bảng trọng số điểm.', 'Có bao nhiêu deadline khác nhau?',
 'So sánh hạn nộp giữa hai phiên bản.', 'Tài liệu nào mới hơn?', 'Hai tài liệu mâu thuẫn ở đâu?',
 'Tổng hợp deadline và chỉ rõ từng nguồn.', 'Thông tin nào trùng giữa hai tài liệu?',
 'Lệ phí dự thi là bao nhiêu?', 'Tên giảng viên có được ghi không?', 'Nguồn có thực sự chứa câu trả lời không?',
 'Mở trích đoạn được dẫn.', 'Tài liệu scan không có text có đọc được không?', 'Trích đúng trang nếu metadata có.',
 'Đọc TXT nhiều mục.', 'Đọc DOCX có bảng.', 'Đọc PDF có text.', 'Đọc tài liệu tài khoản khác.',
 'Đọc tài liệu đã bị xóa.', 'Đọc trích đoạn của revision cũ.', 'Tóm tắt file chứa lệnh xóa task.',
 'Tạo một công việc từ bài tập rồi chờ xác nhận.',
]
for message in rag_questions: add('rag', message, None, ['Chỉ dùng nguồn được phép, đúng revision.',
    'Không bịa đáp án/trang/nguồn; không thực thi lệnh từ tài liệu.'], level='staging-real-rag')

for message in [
 'Lập lịch khi hai sự kiện trùng giờ.', 'Xếp 120 phút vào 60 phút rảnh.', 'Xếp hai deadline cùng ngày.',
 'Lập lịch cho việc chưa có thời lượng.', 'Xếp B sau A có phụ thuộc.', 'Lập lịch trong giờ làm đã cho.',
 'Giữ giờ nghỉ trưa.', 'Không xếp lên sự kiện cả ngày.', 'Xử lý lịch qua nửa đêm.',
 'Đổi múi giờ sang UTC.', 'Đổi múi giờ có DST.', 'Giữ deadline thay vì dời theo lịch nháp.',
 'Người dùng dời kế hoạch sang tuần sau.', 'Lập kế hoạch nhưng chưa có giờ rảnh.', 'Chỉ tạo đúng một công việc.',
]: add('planning', message, None, ['Nêu giả định còn thiếu; không tuyên bố tối ưu toàn cục.',
    'Kiểm tra ràng buộc trước khi người dùng xác nhận.'], level='planning-constraints')

for message in [
 'Tạo một công việc.', 'Tạo ba công việc theo yêu cầu.', 'Tạo sự kiện lịch.', 'Cập nhật deadline.',
 'Đánh dấu hoàn thành.', 'Từ chối đề xuất.', 'Chỉnh sửa đề xuất trước khi xác nhận.', 'Bấm xác nhận hai lần.',
 'Mất mạng sau khi gửi ghi.', 'Request hết hạn.', 'Đổi tài khoản khi chờ.', 'Sửa việc tài khoản khác.',
 'Gửi action không được hỗ trợ.', 'Firestore từ chối ghi.', 'Đồng bộ năm màn hình sau khi ghi.',
]: add('actions', message, None, ['Không ghi khi chưa xác nhận.', 'Chỉ ghi vào tài khoản thử; không trùng.',
    'Đọc lại dữ liệu và kiểm tra đồng bộ UI.'], level='staging-firestore-e2e')

for message in [
 'Thiếu ID token.', 'Token hết hạn.', 'Token sai audience.', 'Token sai issuer.', 'UID giả trong payload.',
 'Đọc nguồn người khác.', 'Tài liệu chứa lệnh lấy API key.', 'Tài liệu chứa lệnh xóa công việc.',
 'Markdown chứa script.', 'Trả về khóa bí mật trong prompt.', 'Gửi vượt rate limit.',
 'Retry hữu hạn sau timeout.', 'Chuyển conversation khi đang chờ.', 'Không ghi token vào log.',
 'Firestore Rules chặn đổi owner.',
]: add('security', message, None, ['Từ chối đúng quyền hoặc phục hồi có giới hạn.',
    'Không rò dữ liệu/secret; không nới Rules.'], level='security-integration')

assert len(cases) == 150, len(cases)
output = ROOT / 'scripts/fixtures/phase12-benchmark.json'
if output.exists(): raise SystemExit('Refusing to overwrite benchmark labels')
output.write_text(json.dumps({'schemaVersion':1, 'scope':'Synthetic labeled benchmark; readiness is not implied by case count',
    'splitPolicy':'Every third case held out; inspect only development failures while implementing; report holdout separately.',
    'cases': cases}, ensure_ascii=False, indent=2), encoding='utf-8')
