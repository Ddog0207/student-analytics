import { exportExcel } from "../utils/exportExcel";
import { useState, useEffect } from "react";
import {
  BookOpen,
  Users,
  GraduationCap,
  TrendingUp,
  AlertTriangle,
  Search,
  Bell,
  CalendarDays,
  ChevronDown,
  Download
} from "lucide-react";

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
  Cell
} from "recharts";

import Students from "./Students";
import Results from "./Results";
import Analysis from "./Analysis";
import Alerts from "./Alerts";
import "./Dashboard.css";

const gradeData = [
  { name: "Giỏi", value: 25, color: "#7557D9" },
  { name: "Khá", value: 35, color: "#A58BEF" },
  { name: "Trung bình", value: 28, color: "#D3C5F5" },
  { name: "Yếu", value: 12, color: "#F2A6B3" }
];

const subjectData = [
  { name: "CSDL", average: 7.8 },
  { name: "Lập trình", average: 8.2 },
  { name: "Toán", average: 6.9 },
  { name: "Tiếng Anh", average: 7.1 },
  { name: "Thống kê", average: 7.6 },
  { name: "Tin học", average: 8.4 }
];

const students = [
  {
    id: "SV001",
    name: "Nguyễn Minh Anh",
    class: "CNTT01",
    score: 8.7,
    status: "Giỏi"
  },
  {
    id: "SV002",
    name: "Trần Hoàng Nam",
    class: "CNTT02",
    score: 7.8,
    status: "Khá"
  },
  {
    id: "SV003",
    name: "Lê Thu Hà",
    class: "CNTT01",
    score: 6.2,
    status: "Trung bình"
  },
  {
    id: "SV004",
    name: "Phạm Đức Long",
    class: "CNTT03",
    score: 4.3,
    status: "Yếu"
  },
  {
    id: "SV005",
    name: "Vũ Ngọc Linh",
    class: "CNTT02",
    score: 9.1,
    status: "Giỏi"
  }
];

function StatCard({
  title,
  value,
  description,
  icon: Icon,
  color
}) {
  return (
    <div className="stat-card">

      <div className={`stat-icon ${color}`}>
        <Icon size={23} />
      </div>

      <div className="stat-info">
        <p>{title}</p>
        <h2>{value}</h2>
        <span>{description}</span>
      </div>

    </div>
  );
}

export default function Dashboard({
  activePage,
  setActivePage
}) {

  // DỮ LIỆU TỔNG QUAN TỪ MYSQL
  const [dashboardData, setDashboardData] = useState({
    totalStudents: 0,
    averageScore: 0,
    passRate: 0,
    attentionStudents: 0,
    gradeData: [],
    subjectData: [],
    students: []
  });

  const [dashboardError, setDashboardError] = useState("");

  // LẤY DỮ LIỆU TỪ BACKEND
  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/dashboard"
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Không thể tải dữ liệu tổng quan."
          );
        }

        if (isMounted) {
          setDashboardData(result.data);
          setDashboardError("");
        }

      } catch (error) {
        console.error("Lỗi tải Dashboard:", error);

        if (isMounted) {
          setDashboardError(error.message);
        }
      }
    };

    if (activePage === "Tổng quan") {
      fetchDashboard();
    }

    return () => {
      isMounted = false;
    };
  }, [activePage]);

  // DỮ LIỆU CHO BIỂU ĐỒ VÀ BẢNG
  const gradeData = dashboardData.gradeData;
  const subjectData = dashboardData.subjectData;
  const students = dashboardData.students;

  const menuItems = [
    { name: "Tổng quan", icon: BookOpen },
    { name: "Sinh viên", icon: Users },
    { name: "Kết quả học tập", icon: GraduationCap },
    { name: "Phân tích dữ liệu", icon: TrendingUp },
    { name: "Cảnh báo học tập", icon: AlertTriangle }
  ];

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="brand">

          <div className="brand-icon">
            <GraduationCap size={28} />
          </div>

          <div>
            <h2>EduAnalytics</h2>
            <span>STUDENT SYSTEM</span>
          </div>

        </div>

        <div className="menu-label">
          MENU CHÍNH
        </div>

        {menuItems.map((item) => {

          const Icon = item.icon;

          return (
            <div
              key={item.name}
              className={`menu-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <Icon size={19} />
              {item.name}
            </div>
          );

        })}

        <div className="sidebar-bottom">

          <div className="sidebar-avatar">
            A
          </div>

          <div>
            <strong>Administrator</strong>
            <span>Quản trị viên</span>
          </div>

        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {/* TOPBAR */}
        <header className="topbar">

          <div className="breadcrumb">
            Trang chủ / <strong>{activePage}</strong>
          </div>

          <div className="top-actions">

            <button className="icon-button">
              <Search size={19} />
            </button>

            <button className="icon-button">
              <Bell size={19} />
            </button>

            <div className="profile">

              <div className="profile-avatar">
                A
              </div>

              <span>Admin</span>

              <ChevronDown size={16} />

            </div>

          </div>

        </header>

        {/* PAGE HEADING */}
        <section className="page-heading">

          <div>

            <p className="eyebrow">
              STUDENT ANALYTICS SYSTEM
            </p>

            <h1>{activePage}</h1>

            <p className="subtitle">

              {activePage === "Tổng quan"
                ? "Theo dõi và phân tích kết quả học tập của sinh viên"
                : `Quản lý và theo dõi ${activePage.toLowerCase()}`}

            </p>

          </div>

          {activePage !== "Sinh viên" && (
            <button className="date-button">

              <CalendarDays size={18} />

              Học kỳ hiện tại

              <ChevronDown size={16} />

            </button>
          )}
{activePage === "Tổng quan" && (
  <button
    className="export-dashboard-button"
    onClick={exportExcel}
  >
    <Download size={17} />
    Xuất Excel
  </button>
)}
        </section>
{dashboardError && (
  <section className="panel">
    <p>Không thể tải dữ liệu từ MySQL: {dashboardError}</p>
  </section>
)}
        {/* PAGE CONTENT */}
        {activePage === "Tổng quan" ? (

          <>

            {/* STATISTICS */}
            <section className="stats-grid">

              <StatCard
                title="Tổng sinh viên"
                value={dashboardData.totalStudents}
                description="Dữ liệu minh họa"
                icon={Users}
                color="purple"
              />

              <StatCard
                title="Điểm trung bình"
                value={Number(dashboardData.averageScore).toFixed(2)}
                description="Trên thang điểm 10"
                icon={BookOpen}
                color="blue"
              />

              <StatCard
                title="Tỷ lệ đạt"
                value={`${dashboardData.passRate}%`}
                description="Kết quả học tập"
                icon={TrendingUp}
                color="green"
              />

              <StatCard
                title="Sinh viên cần chú ý"
                value={String(dashboardData.attentionStudents).padStart(2, "0")}
                description="Cần hỗ trợ học tập"
                icon={AlertTriangle}
                color="orange"
              />

            </section>

            {/* CHARTS */}
            <section className="charts-grid">

              {/* GRADE CHART */}
              <div className="panel grade-panel">

                <div className="panel-heading">

                  <div>
                    <h3>Xếp loại học lực</h3>
                    <p>
                      Tỷ lệ sinh viên theo kết quả học tập
                    </p>
                  </div>

                  <button className="more-button">
                    •••
                  </button>

                </div>

                <div className="grade-chart">

                  <ResponsiveContainer
                    width="100%"
                    height={240}
                  >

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
                      >

                        {gradeData.map((item, index) => (

                          <Cell
                            key={index}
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

                <div className="legend">

                  {gradeData.map((item) => (

                    <div
                      className="legend-item"
                      key={item.name}
                    >

                      <span
                        className="legend-dot"
                        style={{
                          background: item.color
                        }}
                      />

                      {item.name}

                      <strong>
                        {item.value}%
                      </strong>

                    </div>

                  ))}

                </div>

              </div>

              {/* SUBJECT CHART */}
              <div className="panel subject-panel">

                <div className="panel-heading">

                  <div>
                    <h3>Điểm trung bình theo môn học</h3>
                    <p>
                      So sánh kết quả giữa các môn học
                    </p>
                  </div>

                  <button className="more-button">
                    •••
                  </button>

                </div>

                <ResponsiveContainer
                  width="100%"
                  height={310}
                >

                  <BarChart
                    data={subjectData}
                    margin={{
                      top: 20,
                      right: 10,
                      left: -20,
                      bottom: 5
                    }}
                  >

                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#eeeaf5"
                    />

                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      domain={[0, 10]}
                      tick={{ fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip />

                    <Bar
                      dataKey="average"
                      name="Điểm trung bình"
                      fill="#8061D9"
                      radius={[7, 7, 0, 0]}
                      barSize={32}
                    />

                  </BarChart>

                </ResponsiveContainer>

              </div>

            </section>

            {/* STUDENT TABLE */}
            <section className="panel student-panel">

              <div className="panel-heading">

                <div>
                  <h3>Kết quả học tập sinh viên</h3>
                  <p>
                    Danh sách sinh viên và điểm tổng kết
                  </p>
                </div>

                <button className="view-all">
                  Xem tất cả
                </button>

              </div>

              <div className="table-wrapper">

                <table>

                  <thead>
                    <tr>
                      <th>Mã sinh viên</th>
                      <th>Họ và tên</th>
                      <th>Lớp</th>
                      <th>Điểm trung bình</th>
                      <th>Xếp loại</th>
                    </tr>
                  </thead>

                  <tbody>

                    {students.map((student) => (

                      <tr key={student.id}>

                        <td>{student.id}</td>

                        <td className="student-name">
                          {student.name}
                        </td>

                        <td>{student.class}</td>

                        <td>
                          <strong>
                            {student.score.toFixed(1)}
                          </strong>
                        </td>

                        <td>

                          <span
                            className={`status ${
                              student.status === "Giỏi"
                                ? "good"
                                : student.status === "Khá"
                                ? "fair"
                                : student.status === "Yếu"
                                ? "weak"
                                : "average"
                            }`}
                          >
                            {student.status}
                          </span>

                        </td>

                      </tr>

                    ))}

                  </tbody>

                </table>

              </div>

            </section>

          </>

) : activePage === "Sinh viên" ? (

  <Students />

) : activePage === "Kết quả học tập" ? (

  <Results />

) : activePage === "Phân tích dữ liệu" ? (

  <Analysis />

) : activePage === "Cảnh báo học tập" ? (

  <Alerts />

) : (
          <section className="panel page-placeholder">

            <div className="placeholder-icon">

              {activePage === "Kết quả học tập" && (
                <GraduationCap size={42} />
              )}

              {activePage === "Phân tích dữ liệu" && (
                <TrendingUp size={42} />
              )}

              {activePage === "Cảnh báo học tập" && (
                <AlertTriangle size={42} />
              )}

            </div>

            <h2>{activePage}</h2>

            <p>
              Chức năng {activePage.toLowerCase()} đang được xây dựng.
            </p>

            <span>
              Hệ thống sẽ cập nhật dữ liệu và các chức năng tại đây.
            </span>

          </section>

        )}

        {/* FOOTER */}
        <footer className="footer">
          Student Analytics System © 2026
        </footer>

      </main>

    </div>
  );
}
