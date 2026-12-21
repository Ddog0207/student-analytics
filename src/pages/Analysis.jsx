
import { useState, useEffect } from "react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";

import "./Analysis.css";

const API_URL = "http://localhost:5000/api/analytics";

function AnalysisCard({ title, value, description }) {
  return (
    <div className="analysis-stat-card">
      <p>{title}</p>
      <h2>{value}</h2>
      <span>{description}</span>
    </div>
  );
}

export default function Analysis() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [subjects, setSubjects] = useState([]);
const [semesters, setSemesters] = useState([]);
const [selectedSubject, setSelectedSubject] = useState("");
const [selectedSemester, setSelectedSemester] = useState("");
// LẤY DANH SÁCH MÔN HỌC VÀ HỌC KỲ
useEffect(() => {
  const fetchOptions = async () => {
    try {
      const response = await fetch(
        "http://localhost:5000/api/result-options"
      );

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message);
      }

      setSubjects(result.subjects);
      setSemesters(result.semesters);

    } catch (error) {
      console.error("Lỗi lấy danh sách bộ lọc:", error);
    }
  };

  fetchOptions();
}, []);

  // LẤY DỮ LIỆU PHÂN TÍCH TỪ MYSQL
// LẤY DỮ LIỆU PHÂN TÍCH TỪ MYSQL THEO BỘ LỌC
useEffect(() => {
  let isMounted = true;

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (selectedSemester) {
        params.append("semesterId", selectedSemester);
      }

      if (selectedSubject) {
        params.append("subjectId", selectedSubject);
      }

      const url = params.toString()
        ? `${API_URL}?${params.toString()}`
        : API_URL;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Không thể kết nối Backend!");
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.message || "Không thể tải dữ liệu phân tích!");
      }

      if (isMounted) {
        setAnalytics(result.data);
      }

    } catch (error) {
      console.error("Lỗi phân tích dữ liệu:", error);

      if (isMounted) {
        setError(error.message);
      }

    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  };

  fetchAnalytics();

  return () => {
    isMounted = false;
  };
}, [selectedSemester, selectedSubject]);

  // TRẠNG THÁI ĐANG TẢI
  if (loading) {
    return (
      <div className="analysis-page">
        {/* BỘ LỌC HỌC KỲ VÀ MÔN HỌC */}
<section className="analysis-filters">

  <div className="analysis-filter-item">
    <label htmlFor="semesterFilter">Chọn học kỳ</label>

    <select
      id="semesterFilter"
      value={selectedSemester}
      onChange={(e) => setSelectedSemester(e.target.value)}
    >
      <option value="">Tất cả học kỳ</option>

      {semesters.map((semester) => (
        <option key={semester.id} value={semester.id}>
          {semester.name} - {semester.academicYear}
        </option>
      ))}
    </select>
  </div>

  <div className="analysis-filter-item">
    <label htmlFor="subjectFilter">Chọn môn học</label>

    <select
      id="subjectFilter"
      value={selectedSubject}
      onChange={(e) => setSelectedSubject(e.target.value)}
    >
      <option value="">Tất cả môn học</option>

      {subjects.map((subject) => (
        <option key={subject.id} value={subject.id}>
          {subject.name}
        </option>
      ))}
    </select>
  </div>
      
</section>
        <section className="analysis-panel">
          Đang tải dữ liệu phân tích từ MySQL...
        </section>
      </div>
    );
  }

  // TRẠNG THÁI LỖI
  if (error) {
    return (
      <div className="analysis-page">
        <section className="analysis-panel">
          <h3>Không thể tải dữ liệu phân tích</h3>
          <p>{error}</p>
        </section>
      </div>
    );
  }

  if (!analytics) {
    return null;
  }

  // LẤY DỮ LIỆU BIỂU ĐỒ
  const {
    totalStudents,
    totalResults,
    averageScore,
    passRate,
    passed,
    failed,
    gradeData,
    subjectData,
    studyData,
    attendanceData,
    absenceData
  } = analytics;

  // TÌM NHÓM TỰ HỌC CÓ ĐIỂM CAO NHẤT
  const bestStudy = [...studyData].sort(
    (a, b) => b.score - a.score
  )[0];

  // TÌM NHÓM CHUYÊN CẦN CÓ ĐIỂM CAO NHẤT
  const bestAttendance = [...attendanceData].sort(
    (a, b) => b.score - a.score
  )[0];

  // TÌM NHÓM NGHỈ HỌC NHIỀU CÓ ĐIỂM THẤP NHẤT
  const highAbsence = absenceData.find(
    (item) => item.absences === "Trên 5 buổi"
  );

  return (
    <div className="analysis-page">

      {/* THỐNG KÊ TỔNG QUAN */}
      <section className="analysis-stats">

        <AnalysisCard
          title="Tổng sinh viên"
          value={totalStudents}
          description="Dữ liệu từ MySQL"
        />

        <AnalysisCard
          title="Điểm trung bình"
          value={Number(averageScore).toFixed(2)}
          description="Trên thang điểm 10"
        />

        <AnalysisCard
          title="Tỷ lệ đạt"
          value={`${passRate}%`}
          description={`${passed} lượt đạt`}
        />

        <AnalysisCard
          title="Số lượt không đạt"
          value={failed}
          description={`${totalResults} kết quả học tập`}
        />

      </section>

      {/* CÁC BIỂU ĐỒ */}
      <section className="analysis-chart-grid">

        {/* THỜI GIAN TỰ HỌC */}
        <div className="analysis-panel">

          <div className="analysis-panel-heading">
            <div>
              <h3>Thời gian tự học và điểm trung bình</h3>
              <p>So sánh điểm theo số giờ tự học mỗi ngày</p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={studyData}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="hours"
                tick={{ fontSize: 11 }}
              />

              <YAxis
                domain={[0, 10]}
                tick={{ fontSize: 12 }}
              />

              <Tooltip />

              <Bar
                dataKey="score"
                name="Điểm trung bình"
                fill="#7557D9"
                radius={[7, 7, 0, 0]}
                barSize={45}
              />

            </BarChart>
          </ResponsiveContainer>

        </div>

        {/* CHUYÊN CẦN */}
        <div className="analysis-panel">

          <div className="analysis-panel-heading">
            <div>
              <h3>Chuyên cần và điểm trung bình</h3>
              <p>So sánh điểm theo tỷ lệ tham gia lớp học</p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={attendanceData}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="attendance"
                tick={{ fontSize: 11 }}
              />

              <YAxis
                domain={[0, 10]}
                tick={{ fontSize: 12 }}
              />

              <Tooltip />

              <Line
                type="monotone"
                dataKey="score"
                name="Điểm trung bình"
                stroke="#20A477"
                strokeWidth={3}
                dot={{ r: 5 }}
                activeDot={{ r: 7 }}
              />

            </LineChart>
          </ResponsiveContainer>

        </div>

        {/* SỐ BUỔI NGHỈ */}
        <div className="analysis-panel">

          <div className="analysis-panel-heading">
            <div>
              <h3>Số buổi nghỉ và kết quả học tập</h3>
              <p>So sánh điểm theo số buổi nghỉ học</p>
            </div>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={absenceData}>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="absences"
                tick={{ fontSize: 11 }}
              />

              <YAxis
                domain={[0, 10]}
                tick={{ fontSize: 12 }}
              />

              <Tooltip />

              <Bar
                dataKey="score"
                name="Điểm trung bình"
                fill="#E59A43"
                radius={[7, 7, 0, 0]}
                barSize={48}
              />

            </BarChart>
          </ResponsiveContainer>

        </div>

        {/* XẾP LOẠI HỌC LỰC */}
        <div className="analysis-panel">

          <div className="analysis-panel-heading">
            <div>
              <h3>Cơ cấu xếp loại học lực</h3>
              <p>Tỷ lệ sinh viên theo kết quả học tập</p>
            </div>
          </div>

          <div className="analysis-pie-chart">

            <ResponsiveContainer width="100%" height={260}>
              <PieChart>

                <Pie
                  data={gradeData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                  label
                >
                  {gradeData.map((item) => (
                    <Cell
                      key={item.name}
                      fill={item.color}
                    />
                  ))}
                </Pie>

                <Tooltip
                  formatter={(value) => `${value}%`}
                />

              </PieChart>
            </ResponsiveContainer>

          </div>

          <div className="analysis-legend">
            {gradeData.map((item) => (
              <div key={item.name}>

                <span
                  className="analysis-legend-dot"
                  style={{ background: item.color }}
                />

                <span>{item.name}</span>

                <strong>{item.value}%</strong>

              </div>
            ))}
          </div>

        </div>

      </section>

      {/* PHÂN TÍCH VÀ NHẬN XÉT */}
      <section className="analysis-insights">

        <div className="analysis-insights-heading">
          <h3>Nhận xét và đánh giá dữ liệu</h3>

          <p>
            Tổng hợp xu hướng từ dữ liệu học tập trong MySQL
          </p>
        </div>

        <div className="insight-item">

          <div className="insight-number">01</div>

          <div>
            <h4>Thời gian tự học</h4>

            <p>
              Nhóm {bestStudy?.hours || "chưa có dữ liệu"} có
              điểm trung bình cao nhất, đạt{" "}
              {bestStudy?.score.toFixed(2) || "0"} điểm.
            </p>
          </div>

        </div>

        <div className="insight-item">

          <div className="insight-number">02</div>

          <div>
            <h4>Tỷ lệ chuyên cần</h4>

            <p>
              Nhóm {bestAttendance?.attendance || "chưa có dữ liệu"} có
              điểm trung bình cao nhất, đạt{" "}
              {bestAttendance?.score.toFixed(2) || "0"} điểm.
            </p>
          </div>

        </div>

        <div className="insight-item">

          <div className="insight-number">03</div>

          <div>
            <h4>Số buổi nghỉ học</h4>

            <p>
              {highAbsence
                ? `Nhóm nghỉ trên 5 buổi có điểm trung bình ${highAbsence.score.toFixed(2)} điểm.`
                : "Chưa có dữ liệu nhóm sinh viên nghỉ trên 5 buổi."}
            </p>
          </div>

        </div>

      </section>

      <p className="analysis-note">
        Tổng số sinh viên: {totalStudents}. Tổng số kết quả học tập: {totalResults}.
        Số liệu được truy vấn trực tiếp từ MySQL.
        Các mối liên hệ thống kê không tự chứng minh quan hệ nhân quả.
      </p>

    </div>
  );
}
