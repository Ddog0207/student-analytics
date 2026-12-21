
import { useState, useEffect } from "react";
import {
  Search,
  AlertTriangle,
  ShieldAlert,
  Users,
  CheckCircle2
} from "lucide-react";

import "./Alerts.css";

const API_URL = "http://localhost:5000/api/alerts";

export default function Alerts() {
  const [students, setStudents] = useState([]);
  const [summary, setSummary] = useState({
    totalStudents: 0,
    high: 0,
    medium: 0,
    low: 0,
    insufficient: 0
  });

  const [keyword, setKeyword] = useState("");
  const [riskFilter, setRiskFilter] = useState("Tất cả");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // LẤY DỮ LIỆU CẢNH BÁO TỪ MYSQL
  useEffect(() => {
    let isMounted = true;

    const fetchAlerts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Không thể kết nối Backend!");
        }

        const result = await response.json();

        if (!result.success) {
          throw new Error(result.message);
        }

        if (isMounted) {
          setStudents(result.data);
          setSummary(result.summary);
        }

      } catch (error) {
        console.error("Lỗi tải cảnh báo:", error);

        if (isMounted) {
          setError(error.message);
        }

      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchAlerts();

    return () => {
      isMounted = false;
    };
  }, []);

  // TÌM KIẾM VÀ LỌC
  const filteredStudents = students.filter((student) => {
    const search = keyword.trim().toLowerCase();

    const matchesKeyword =
      student.id.toLowerCase().includes(search) ||
      student.name.toLowerCase().includes(search) ||
      student.className.toLowerCase().includes(search);

    const matchesRisk =
      riskFilter === "Tất cả" ||
      student.riskLevel === riskFilter;

    return matchesKeyword && matchesRisk;
  });

  // XÁC ĐỊNH CLASS MỨC CẢNH BÁO
  const getRiskClass = (level) => {
    if (level === "Cao") return "high";
    if (level === "Trung bình") return "medium";
    if (level === "Thấp") return "low";
    return "insufficient";
  };

  return (
    <div className="alerts-page">

      {/* THỐNG KÊ CẢNH BÁO */}
      <section className="alerts-stats">

        <div className="alert-stat-card">
          <div className="alert-stat-icon purple">
            <Users size={23} />
          </div>

          <div>
            <p>Tổng sinh viên theo dõi</p>
            <h2>{summary.totalStudents}</h2>
          </div>
        </div>

        <div className="alert-stat-card">
          <div className="alert-stat-icon red">
            <ShieldAlert size={23} />
          </div>

          <div>
            <p>Nguy cơ cao</p>
            <h2>{summary.high}</h2>
          </div>
        </div>

        <div className="alert-stat-card">
          <div className="alert-stat-icon orange">
            <AlertTriangle size={23} />
          </div>

          <div>
            <p>Nguy cơ trung bình</p>
            <h2>{summary.medium}</h2>
          </div>
        </div>

        <div className="alert-stat-card">
          <div className="alert-stat-icon green">
            <CheckCircle2 size={23} />
          </div>

          <div>
            <p>Nguy cơ thấp</p>
            <h2>{summary.low}</h2>
          </div>
        </div>

      </section>

      {/* DANH SÁCH CẢNH BÁO */}
      <section className="alerts-panel">

        <div className="alerts-heading">
          <div>
            <h2>Danh sách cảnh báo học tập</h2>

            <p>
              Theo dõi sinh viên có dấu hiệu học tập sa sút
            </p>
          </div>

          <div className="alerts-total">
            {summary.high + summary.medium} sinh viên cần chú ý
          </div>
        </div>

        {/* TÌM KIẾM VÀ LỌC */}
        <div className="alerts-toolbar">

          <div className="alerts-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Tìm mã sinh viên, họ tên hoặc lớp..."
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </div>

          <select
            value={riskFilter}
            onChange={(event) => setRiskFilter(event.target.value)}
          >
            <option value="Tất cả">Tất cả mức độ</option>
            <option value="Cao">Nguy cơ cao</option>
            <option value="Trung bình">Nguy cơ trung bình</option>
            <option value="Thấp">Nguy cơ thấp</option>
            <option value="Chưa đủ dữ liệu">Chưa đủ dữ liệu</option>
          </select>

        </div>

        {/* BẢNG CẢNH BÁO */}
        <div className="alerts-table-wrapper">

          <table className="alerts-table">

            <thead>
              <tr>
                <th>Mã sinh viên</th>
                <th>Họ và tên</th>
                <th>Lớp</th>
                <th>Điểm TB</th>
                <th>Chuyên cần</th>
                <th>Số buổi nghỉ</th>
                <th>Nộp muộn</th>
                <th>Điểm nguy cơ</th>
                <th>Mức cảnh báo</th>
                <th>Nguyên nhân</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (

                <tr>
                  <td colSpan="10" className="alerts-empty">
                    Đang tải dữ liệu từ MySQL...
                  </td>
                </tr>

              ) : error ? (

                <tr>
                  <td colSpan="10" className="alerts-empty">
                    {error}
                  </td>
                </tr>

              ) : filteredStudents.length > 0 ? (

                filteredStudents.map((student) => (

                  <tr key={student.id}>

                    <td className="alert-student-id">
                      {student.id}
                    </td>

                    <td>
                      <strong>{student.name}</strong>
                    </td>

                    <td>{student.className}</td>

                    <td>
                      {student.average === null
                        ? "Chưa có"
                        : Number(student.average).toFixed(2)}
                    </td>

                    <td>{student.attendance}%</td>

                    <td>{student.absences}</td>

                    <td>{student.lateAssignments}</td>

                    <td>
                      <strong>
                        {student.riskScore === null
                          ? "—"
                          : `${student.riskScore}/100`}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`risk-badge ${getRiskClass(student.riskLevel)}`}
                      >
                        {student.riskLevel}
                      </span>
                    </td>

                    <td>
                      <span className="alerts-reasons">
                        {student.reasons.length > 0
                          ? student.reasons.join("; ")
                          : student.riskLevel === "Thấp"
                            ? "Không có dấu hiệu đáng chú ý"
                            : "Chưa có dữ liệu"}
                      </span>
                    </td>

                  </tr>

                ))

              ) : (

                <tr>
                  <td colSpan="10" className="alerts-empty">
                    Không tìm thấy sinh viên phù hợp.
                  </td>
                </tr>

              )}

            </tbody>

          </table>

        </div>

        <p className="alerts-footer">
          Đang hiển thị {filteredStudents.length} / {students.length} sinh viên
        </p>

      </section>

      {/* TIÊU CHÍ ĐÁNH GIÁ */}
      <section className="alerts-panel risk-explanation">

        <div className="alerts-heading">
          <div>
            <h2>Tiêu chí đánh giá nguy cơ</h2>
            <p>
              Quy tắc tính điểm cảnh báo được sử dụng trong hệ thống
            </p>
          </div>
        </div>

        <div className="risk-rule-grid">

          <div className="risk-rule">
            <h4>Điểm trung bình</h4>
            <p>Dưới 4 điểm: cộng 40 điểm nguy cơ.</p>
            <p>Dưới 5 điểm: cộng 25 điểm nguy cơ.</p>
            <p>Dưới 6 điểm: cộng 15 điểm nguy cơ.</p>
          </div>

          <div className="risk-rule">
            <h4>Tỷ lệ chuyên cần</h4>
            <p>Dưới 70%: cộng 30 điểm nguy cơ.</p>
            <p>Dưới 80%: cộng 20 điểm nguy cơ.</p>
            <p>Dưới 90%: cộng 10 điểm nguy cơ.</p>
          </div>

          <div className="risk-rule">
            <h4>Số buổi nghỉ học</h4>
            <p>Từ 6 buổi: cộng 20 điểm nguy cơ.</p>
            <p>Từ 4 buổi: cộng 12 điểm nguy cơ.</p>
            <p>Từ 2 buổi: cộng 5 điểm nguy cơ.</p>
          </div>

          <div className="risk-rule">
            <h4>Bài tập nộp muộn</h4>
            <p>Từ 4 lần: cộng 10 điểm nguy cơ.</p>
            <p>Từ 2 lần: cộng 5 điểm nguy cơ.</p>
          </div>

        </div>

        <div className="risk-level-guide">

          <span>
            <i className="risk-dot high"></i>
            Cao: từ 60 điểm
          </span>

          <span>
            <i className="risk-dot medium"></i>
            Trung bình: từ 35 đến 59 điểm
          </span>

          <span>
            <i className="risk-dot low"></i>
            Thấp: dưới 35 điểm
          </span>

        </div>

      </section>

      <p className="alerts-note">
        Lưu ý: Điểm nguy cơ được tính theo bộ quy tắc minh họa.
        Sinh viên chưa có điểm được đánh dấu chưa đủ dữ liệu,
        không tự động xếp vào nhóm nguy cơ thấp.
      </p>

    </div>
  );
}
