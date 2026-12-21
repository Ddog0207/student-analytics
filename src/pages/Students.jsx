
import { useState, useEffect } from "react";
import {
  Search,
  UserPlus,
  Users,
  Filter,
  X,
  Save,
  Pencil,
  Trash2
} from "lucide-react";

import "./Students.css";

const API_URL = "http://localhost:5000/api/students";

// CHUYỂN DỮ LIỆU MYSQL THÀNH DỮ LIỆU REACT
function formatStudent(student) {
  return {
    id: student.id,
    name: student.name,
    className: student.class,
    faculty: student.faculty,
    email: student.email || ""
  };
}

// LẤY DANH SÁCH SINH VIÊN TỪ MYSQL
async function fetchStudentsFromAPI() {
  const response = await fetch(API_URL);
  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Không thể tải sinh viên!");
  }

  return result.data.map(formatStudent);
}

export default function Students() {
  const [students, setStudents] = useState([]);
  const [keyword, setKeyword] = useState("");
  const [selectedClass, setSelectedClass] = useState("Tất cả");

  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    id: "",
    name: "",
    className: "CNTT01",
    email: ""
  });

  const [editFormData, setEditFormData] = useState({
    name: "",
    className: "CNTT01",
    email: ""
  });

  // TẢI DANH SÁCH SINH VIÊN
  const refreshStudents = async () => {
    const data = await fetchStudentsFromAPI();
    setStudents(data);
  };

  useEffect(() => {
    let isMounted = true;

    const loadStudents = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await fetchStudentsFromAPI();

        if (isMounted) {
          setStudents(data);
        }
      } catch (error) {
        console.error("Lỗi tải sinh viên:", error);

        if (isMounted) {
          setError(error.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadStudents();

    return () => {
      isMounted = false;
    };
  }, []);

  // TÌM KIẾM VÀ LỌC
  const filteredStudents = students.filter((student) => {
    const search = keyword.trim().toLowerCase();

    const matchesKeyword =
      student.id.toLowerCase().includes(search) ||
      student.name.toLowerCase().includes(search);

    const matchesClass =
      selectedClass === "Tất cả" ||
      student.className === selectedClass;

    return matchesKeyword && matchesClass;
  });

  // THAY ĐỔI FORM THÊM
  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // THAY ĐỔI FORM SỬA
  const handleEditInputChange = (event) => {
    const { name, value } = event.target;

    setEditFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // THÊM SINH VIÊN VÀO MYSQL
  const handleAddStudent = async (event) => {
    event.preventDefault();

    const newId = formData.id.trim().toUpperCase();
    const newName = formData.name.trim();
    const newEmail = formData.email.trim();

    if (!newId || !newName || !newEmail) {
      alert("Vui lòng nhập đầy đủ thông tin.");
      return;
    }

    const duplicated = students.some(
      (student) =>
        student.id.toLowerCase() === newId.toLowerCase()
    );

    if (duplicated) {
      alert("Mã sinh viên đã tồn tại.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id: newId,
          name: newName,
          email: newEmail,
          className: formData.className
        })
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Không thể thêm sinh viên.");
      }

      await refreshStudents();

      setFormData({
        id: "",
        name: "",
        className: "CNTT01",
        email: ""
      });

      setShowForm(false);

      alert("Thêm sinh viên thành công! Dữ liệu đã lưu vào MySQL.");

    } catch (error) {
      console.error("Lỗi thêm sinh viên:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // MỞ FORM SỬA
  const openEditForm = (student) => {
    setEditingStudent(student);

    setEditFormData({
      name: student.name,
      className: student.className,
      email: student.email
    });
  };

  // CẬP NHẬT SINH VIÊN VÀO MYSQL
  const handleUpdateStudent = async (event) => {
    event.preventDefault();

    if (!editingStudent) return;

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/${encodeURIComponent(editingStudent.id)}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            name: editFormData.name.trim(),
            email: editFormData.email.trim(),
            className: editFormData.className
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Không thể sửa sinh viên.");
      }

      await refreshStudents();

      setEditingStudent(null);

      alert("Cập nhật thông tin sinh viên thành công!");

    } catch (error) {
      console.error("Lỗi sửa sinh viên:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  // XÓA SINH VIÊN KHỎI MYSQL
  const handleDeleteStudent = async (student) => {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa sinh viên ${student.name} (${student.id}) không?`
    );

    if (!confirmed) return;

    try {
      setSaving(true);

      const response = await fetch(
        `${API_URL}/${encodeURIComponent(student.id)}`,
        {
          method: "DELETE"
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Không thể xóa sinh viên.");
      }

      await refreshStudents();

      alert("Đã xóa sinh viên thành công!");

    } catch (error) {
      console.error("Lỗi xóa sinh viên:", error);
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="students-page">

      {/* THỐNG KÊ SINH VIÊN */}
      <div className="students-summary">

        <div className="students-summary-icon">
          <Users size={25} />
        </div>

        <div>
          <span>Tổng số sinh viên</span>
          <h2>{students.length}</h2>
          <small>Đang có trong danh sách</small>
        </div>

      </div>

      <section className="students-panel">

        {/* TIÊU ĐỀ */}
        <div className="students-heading">

          <div>
            <h2>Danh sách sinh viên</h2>
            <p>Quản lý thông tin sinh viên trong hệ thống</p>
          </div>

          <button
            className="add-student-button"
            onClick={() => setShowForm(true)}
            disabled={loading || saving}
          >
            <UserPlus size={17} />
            Thêm sinh viên
          </button>

        </div>

        {/* TÌM KIẾM VÀ LỌC */}
        <div className="students-toolbar">

          <div className="student-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Tìm theo mã sinh viên hoặc họ tên..."
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </div>

          <div className="student-filter">
            <Filter size={17} />

            <select
              value={selectedClass}
              onChange={(event) => setSelectedClass(event.target.value)}
            >
              <option value="Tất cả">Tất cả các lớp</option>
              <option value="CNTT01">CNTT01</option>
              <option value="CNTT02">CNTT02</option>
              <option value="CNTT03">CNTT03</option>
            </select>
          </div>

        </div>

        {/* BẢNG SINH VIÊN */}
        <div className="students-table-wrapper">

          <table className="students-table">

            <thead>
              <tr>
                <th>Mã sinh viên</th>
                <th>Họ và tên</th>
                <th>Lớp</th>
                <th>Khoa</th>
                <th>Email</th>
                <th>Thao tác</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="6" className="no-students">
                    Đang tải dữ liệu sinh viên...
                  </td>
                </tr>

              ) : error ? (

                <tr>
                  <td colSpan="6" className="no-students">
                    {error}
                  </td>
                </tr>

              ) : filteredStudents.length > 0 ? (

                filteredStudents.map((student) => (
                  <tr key={student.id}>

                    <td>
                      <strong className="student-id">
                        {student.id}
                      </strong>
                    </td>

                    <td className="student-fullname">
                      {student.name}
                    </td>

                    <td>
                      <span className="class-label">
                        {student.className}
                      </span>
                    </td>

                    <td>{student.faculty}</td>

                    <td>{student.email}</td>

                    <td>
                      <div className="student-actions">

                        <button
                          className="edit-student-button"
                          onClick={() => openEditForm(student)}
                          disabled={saving}
                          title="Sửa thông tin"
                        >
                          <Pencil size={15} />
                          Sửa
                        </button>

                        <button
                          className="delete-student-button"
                          onClick={() => handleDeleteStudent(student)}
                          disabled={saving}
                          title="Xóa sinh viên"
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
                  <td colSpan="6" className="no-students">
                    Không tìm thấy sinh viên phù hợp.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        <div className="students-table-footer">
          Đang hiển thị {filteredStudents.length} / {students.length} sinh viên
        </div>

      </section>

      {/* FORM THÊM SINH VIÊN */}
      {showForm && (
        <div className="student-modal-overlay">

          <form
            className="student-modal"
            onSubmit={handleAddStudent}
          >

            <div className="student-modal-heading">
              <div>
                <h2>Thêm sinh viên</h2>
                <p>Nhập thông tin sinh viên mới</p>
              </div>

              <button
                type="button"
                className="close-modal-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <label>Mã sinh viên</label>
            <input
              name="id"
              value={formData.id}
              onChange={handleInputChange}
              placeholder="Ví dụ: SV010"
              required
            />

            <label>Họ và tên</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleInputChange}
              placeholder="Nhập họ và tên"
              required
            />

            <label>Lớp</label>
            <select
              name="className"
              value={formData.className}
              onChange={handleInputChange}
            >
              <option value="CNTT01">CNTT01</option>
              <option value="CNTT02">CNTT02</option>
              <option value="CNTT03">CNTT03</option>
            </select>

            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              placeholder="example@gmail.com"
              required
            />

            <div className="student-modal-actions">

              <button
                type="button"
                className="cancel-student-button"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Hủy
              </button>

              <button
                type="submit"
                className="save-student-button"
                disabled={saving}
              >
                <Save size={16} />
                {saving ? "Đang lưu..." : "Lưu sinh viên"}
              </button>

            </div>

          </form>

        </div>
      )}

      {/* FORM SỬA SINH VIÊN */}
      {editingStudent && (
        <div className="student-modal-overlay">

          <form
            className="student-modal"
            onSubmit={handleUpdateStudent}
          >

            <div className="student-modal-heading">
              <div>
                <h2>Sửa thông tin sinh viên</h2>
                <p>Cập nhật thông tin trong MySQL</p>
              </div>

              <button
                type="button"
                className="close-modal-button"
                onClick={() => setEditingStudent(null)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <label>Mã sinh viên</label>
            <input
              value={editingStudent.id}
              disabled
            />

            <label>Họ và tên</label>
            <input
              name="name"
              value={editFormData.name}
              onChange={handleEditInputChange}
              required
            />

            <label>Lớp</label>
            <select
              name="className"
              value={editFormData.className}
              onChange={handleEditInputChange}
            >
              <option value="CNTT01">CNTT01</option>
              <option value="CNTT02">CNTT02</option>
              <option value="CNTT03">CNTT03</option>
            </select>

            <label>Email</label>
            <input
              type="email"
              name="email"
              value={editFormData.email}
              onChange={handleEditInputChange}
              required
            />

            <div className="student-modal-actions">

              <button
                type="button"
                className="cancel-student-button"
                onClick={() => setEditingStudent(null)}
                disabled={saving}
              >
                Hủy
              </button>

              <button
                type="submit"
                className="save-student-button"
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
