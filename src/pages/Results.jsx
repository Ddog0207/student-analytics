
import { useState, useEffect } from "react";
import { Plus, X, Save, Pencil, Trash2, Download } from "lucide-react";
import "./Results.css";
import { exportExcel } from "../utils/exportExcel";
const API_URL = "http://localhost:5000/api";

const emptyForm = {
  studentId: "",
  subjectId: "",
  semesterId: "",
  attendance: "",
  homework: "",
  quiz: "",
  midterm: "",
  final: ""
};

const emptyEditForm = {
  attendance: "",
  homework: "",
  quiz: "",
  midterm: "",
  final: ""
};

export default function Results() {
  const [results, setResults] = useState([]);
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [semesters, setSemesters] = useState([]);

  const [keyword, setKeyword] = useState("");
  const [selectedClass, setSelectedClass] = useState("Tất cả");
  const [selectedSemester, setSelectedSemester] = useState("Tất cả");

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  const [editingResult, setEditingResult] = useState(null);
  const [editFormData, setEditFormData] = useState(emptyEditForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // LẤY KẾT QUẢ HỌC TẬP TỪ MYSQL
  const loadResults = async () => {
    const response = await fetch(`${API_URL}/results`);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Không thể tải kết quả học tập."
      );
    }

    setResults(
      result.data.map((item) => ({
        ...item,
        attendance: Number(item.attendance),
        homework: Number(item.homework),
        quiz: Number(item.quiz),
        midterm: Number(item.midterm),
        final: Number(item.final),
        total: Number(item.total)
      }))
    );
  };

  // LẤY DANH SÁCH ĐỂ NHẬP ĐIỂM
  const loadOptions = async () => {
    const response = await fetch(`${API_URL}/result-options`);
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "Không thể tải danh sách nhập điểm."
      );
    }

    setStudents(result.students);
    setSubjects(result.subjects);
    setSemesters(result.semesters);

    setFormData((previous) => ({
      ...previous,
      studentId: previous.studentId || String(result.students[0]?.id || ""),
      subjectId: previous.subjectId || String(result.subjects[0]?.id || ""),
      semesterId: previous.semesterId || String(result.semesters[0]?.id || "")
    }));
  };

  // TẢI DỮ LIỆU KHI MỞ TRANG
  useEffect(() => {
    const initialize = async () => {
      try {
        setLoading(true);
        setError("");

        await Promise.all([
          loadResults(),
          loadOptions()
        ]);
      } catch (error) {
        console.error("Lỗi tải dữ liệu:", error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, []);

  // TÌM KIẾM VÀ LỌC
const filteredResults = results.filter((item) => {
  const search = keyword.trim().toLowerCase();

  const matchesKeyword =
    item.studentId.toLowerCase().includes(search) ||
    item.studentName.toLowerCase().includes(search) ||
    item.subject.toLowerCase().includes(search);

  const matchesClass =
    selectedClass === "Tất cả" ||
    item.className === selectedClass;

  const semesterValue = `${item.semester} - ${item.academicYear}`;

  const matchesSemester =
    selectedSemester === "Tất cả" ||
    semesterValue === selectedSemester;

  return matchesKeyword && matchesClass && matchesSemester;
});

  const classList = [
    ...new Set(
      results.map((item) => item.className).filter(Boolean)
    )
  ];

  // THỐNG KÊ
  const average = filteredResults.length
    ? (
        filteredResults.reduce(
          (sum, item) => sum + item.total,
          0
        ) / filteredResults.length
      ).toFixed(2)
    : "0.00";

  const passed = filteredResults.filter(
    (item) => item.status === "Đạt"
  ).length;

  const failed = filteredResults.length - passed;

  // THAY ĐỔI FORM THÊM ĐIỂM
  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // THÊM KẾT QUẢ VÀO MYSQL
  const handleAddResult = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);

      const response = await fetch(`${API_URL}/results`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Không thể lưu kết quả."
        );
      }

      await loadResults();

      setFormData({
        ...emptyForm,
        studentId: formData.studentId,
        subjectId: formData.subjectId,
        semesterId: formData.semesterId
      });

      setShowForm(false);

      alert(
        `Thêm điểm thành công!\nĐiểm tổng: ${result.data.total}\nXếp loại: ${result.data.grade}\nKết quả: ${result.data.status}`
      );

    } catch (error) {
      console.error("Lỗi thêm điểm:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // MỞ FORM SỬA ĐIỂM
  const openEditForm = (item) => {
    setEditingResult(item);

    setEditFormData({
      attendance: String(item.attendance),
      homework: String(item.homework),
      quiz: String(item.quiz),
      midterm: String(item.midterm),
      final: String(item.final)
    });
  };

  // THAY ĐỔI FORM SỬA ĐIỂM
  const handleEditInputChange = (event) => {
    const { name, value } = event.target;

    setEditFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };
// XÓA KẾT QUẢ HỌC TẬP
const handleDeleteResult = async (item) => {
  const confirmed = window.confirm(
    `Bạn có chắc chắn muốn xóa kết quả của ${item.studentName} môn ${item.subject} không?`
  );

  if (!confirmed) return;

  try {
    setSaving(true);

    const response = await fetch(
      `${API_URL}/results/${item.id}`,
      {
        method: "DELETE"
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Không thể xóa kết quả.");
    }

    await loadResults();

    alert("Đã xóa kết quả học tập thành công!");

  } catch (error) {
    console.error("Lỗi xóa kết quả:", error);
    alert(error.message);
  } finally {
    setSaving(false);
  }
};
  // CẬP NHẬT ĐIỂM VÀO MYSQL
  const handleUpdateResult = async (event) => {
    event.preventDefault();

    if (!editingResult) return;

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/results/${editingResult.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(editFormData)
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Không thể cập nhật điểm."
        );
      }

      // TẢI LẠI DỮ LIỆU SAU KHI SỬA
      await loadResults();

      setEditingResult(null);
      setEditFormData(emptyEditForm);

      alert(
        `Cập nhật điểm thành công!\nĐiểm tổng mới: ${result.data.total}\nXếp loại: ${result.data.grade}\nKết quả: ${result.data.status}`
      );

    } catch (error) {
      console.error("Lỗi cập nhật điểm:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="results-page">

      {/* THỐNG KÊ */}
      <section className="results-stats">

        <div className="results-stat-card">
          <span>Tổng số kết quả</span>
          <h2>{results.length}</h2>
        </div>

        <div className="results-stat-card">
          <span>Điểm trung bình</span>
          <h2>{average}</h2>
        </div>

        <div className="results-stat-card">
          <span>Số lượt đạt</span>
          <h2>{passed}</h2>
        </div>

        <div className="results-stat-card">
          <span>Số lượt không đạt</span>
          <h2>{failed}</h2>
        </div>

      </section>

      {/* BẢNG KẾT QUẢ */}
      <section className="results-panel">

        <div className="results-heading">

          <div>
            <h2>Bảng kết quả học tập</h2>
            <p>Theo dõi điểm số và xếp loại của sinh viên</p>
          </div>

          <div className="results-header-actions">

  <button
    className="export-excel-button"
    onClick={exportExcel}
  >
    <Download size={17} />
    Xuất Excel
  </button>

  <button
    className="add-result-button"
    onClick={() => setShowForm(true)}
    disabled={loading}
  >
    <Plus size={17} />
    Thêm kết quả
  </button>

</div>

        </div>

        {/* TÌM KIẾM VÀ LỌC */}
        <div className="results-toolbar">

          <input
            type="text"
            placeholder="Tìm mã sinh viên, họ tên hoặc môn học..."
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />

          <select
            value={selectedClass}
            onChange={(event) => setSelectedClass(event.target.value)}
          >
            <option value="Tất cả">Tất cả các lớp</option>

            {classList.map((className) => (
              <option key={className} value={className}>
                {className}
              </option>
            ))}
          </select>

        </div>

        {/* BẢNG ĐIỂM */}
        <div className="results-table-wrapper">

          <table className="results-table">

            <thead>
              <tr>
                <th>Mã SV</th>
                <th>Họ và tên</th>
                <th>Lớp</th>
                <th>Môn học</th>
                <th>Chuyên cần</th>
                <th>Bài tập</th>
                <th>Quiz</th>
                <th>Giữa kỳ</th>
                <th>Cuối kỳ</th>
                <th>Điểm tổng</th>
                <th>Xếp loại</th>
                <th>Kết quả</th>
                <th>Thao tác</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="13" className="no-result">
                    Đang tải dữ liệu từ MySQL...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="13" className="no-result">
                    {error}
                  </td>
                </tr>
              ) : filteredResults.length > 0 ? (
                filteredResults.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.studentId}</strong></td>
                    <td><strong>{item.studentName}</strong></td>
                    <td>{item.className}</td>
                    <td>{item.subject}</td>
                    <td>{item.attendance.toFixed(1)}</td>
                    <td>{item.homework.toFixed(1)}</td>
                    <td>{item.quiz.toFixed(1)}</td>
                    <td>{item.midterm.toFixed(1)}</td>
                    <td>{item.final.toFixed(1)}</td>
                    <td><strong>{item.total.toFixed(2)}</strong></td>
                    <td>{item.grade}</td>
                    <td>
                      <span
                        className={`result-badge ${
                          item.status === "Đạt" ? "pass" : "fail"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <div className="result-actions">
  <button
    className="edit-result-button"
    onClick={() => openEditForm(item)}
    title="Sửa điểm"
  >
    <Pencil size={15} />
    Sửa
  </button>

  <button
    className="delete-result-button"
    onClick={() => handleDeleteResult(item)}
    disabled={saving}
    title="Xóa kết quả"
  >
    <Trash2 size={15} />
    Xóa
  </button>
</div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="13" className="no-result">
                    Không tìm thấy kết quả phù hợp.
                  </td>
                </tr>
              )}
            </tbody>

          </table>

        </div>

        <p className="results-footer">
          Đang hiển thị {filteredResults.length} / {results.length} kết quả học tập
        </p>

      </section>

      {/* FORM THÊM KẾT QUẢ */}
      {showForm && (
        <div className="result-modal-overlay">

          <form
            className="result-modal"
            onSubmit={handleAddResult}
          >

            <div className="result-modal-heading">
              <div>
                <h2>Thêm kết quả học tập</h2>
                <p>Nhập điểm cho sinh viên</p>
              </div>

              <button
                type="button"
                className="result-close-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <label>Sinh viên</label>
            <select
              name="studentId"
              value={formData.studentId}
              onChange={handleInputChange}
              required
            >
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.code} - {student.name}
                </option>
              ))}
            </select>

            <label>Môn học</label>
            <select
              name="subjectId"
              value={formData.subjectId}
              onChange={handleInputChange}
              required
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>

            <label>Học kỳ</label>
            <select
              name="semesterId"
              value={formData.semesterId}
              onChange={handleInputChange}
              required
            >
              {semesters.map((semester) => (
                <option key={semester.id} value={semester.id}>
                  {semester.name} - {semester.academicYear}
                </option>
              ))}
            </select>

            <div className="result-score-grid">

              {[
                ["attendance", "Chuyên cần (10%)"],
                ["homework", "Bài tập (10%)"],
                ["quiz", "Quiz (10%)"],
                ["midterm", "Giữa kỳ (20%)"],
                ["final", "Cuối kỳ (50%)"]
              ].map(([name, label]) => (
                <div key={name}>
                  <label>{label}</label>
                  <input
                    type="number"
                    name={name}
                    min="0"
                    max="10"
                    step="0.1"
                    value={formData[name]}
                    onChange={handleInputChange}
                    placeholder="0 - 10"
                    required
                  />
                </div>
              ))}

            </div>

            <p className="result-form-note">
              Điểm tổng, xếp loại và trạng thái đạt/trượt sẽ được Backend tự tính.
            </p>

            <div className="result-modal-actions">

              <button
                type="button"
                className="result-cancel-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Hủy
              </button>

              <button
                type="submit"
                className="result-save-button"
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Đang lưu..." : "Lưu kết quả"}
              </button>

            </div>

          </form>
        </div>
      )}

      {/* FORM SỬA KẾT QUẢ */}
      {editingResult && (
        <div className="result-modal-overlay">

          <form
            className="result-modal"
            onSubmit={handleUpdateResult}
          >

            <div className="result-modal-heading">
              <div>
                <h2>Chỉnh sửa kết quả học tập</h2>
                <p>
                  {editingResult.studentId} - {editingResult.studentName}
                </p>
              </div>

              <button
                type="button"
                className="result-close-button"
                onClick={() => setEditingResult(null)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <div className="edit-result-info">
              <p><strong>Môn học:</strong> {editingResult.subject}</p>
              <p><strong>Lớp:</strong> {editingResult.className}</p>
              <p><strong>Học kỳ:</strong> {editingResult.semester}</p>
            </div>

            <div className="result-score-grid">

              {[
                ["attendance", "Chuyên cần (10%)"],
                ["homework", "Bài tập (10%)"],
                ["quiz", "Quiz (10%)"],
                ["midterm", "Giữa kỳ (20%)"],
                ["final", "Cuối kỳ (50%)"]
              ].map(([name, label]) => (
                <div key={name}>
                  <label>{label}</label>

                  <input
                    type="number"
                    name={name}
                    min="0"
                    max="10"
                    step="0.1"
                    value={editFormData[name]}
                    onChange={handleEditInputChange}
                    required
                  />
                </div>
              ))}

            </div>

            <p className="result-form-note">
              Sau khi lưu, hệ thống sẽ tự động tính lại điểm tổng, xếp loại và kết quả.
            </p>

            <div className="result-modal-actions">

              <button
                type="button"
                className="result-cancel-button"
                onClick={() => setEditingResult(null)}
                disabled={saving}
              >
                Hủy
              </button>

              <button
                type="submit"
                className="result-save-button"
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Đang cập nhật..." : "Lưu thay đổi"}
              </button>

            </div>

          </form>
        </div>
      )}

    </div>
  );
}
