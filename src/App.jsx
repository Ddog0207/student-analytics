
import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";

function App() {
  const [activePage, setActivePage] = useState("Tổng quan");

  // Kiểm tra tài khoản đã đăng nhập trước đó
  const [admin, setAdmin] = useState(() => {
    const token = localStorage.getItem("adminToken");
    const savedAdmin = localStorage.getItem("adminInfo");

    if (token && savedAdmin) {
      try {
        return JSON.parse(savedAdmin);
      } catch {
        localStorage.removeItem("adminToken");
        localStorage.removeItem("adminInfo");
      }
    }

    return null;
  });

  // Xử lý đăng nhập thành công
  const handleLogin = (result) => {
    localStorage.setItem("adminToken", result.token);
    localStorage.setItem(
      "adminInfo",
      JSON.stringify(result.admin)
    );

    setAdmin(result.admin);
  };

  // Xử lý đăng xuất
  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminInfo");
    setAdmin(null);
    setActivePage("Tổng quan");
  };

  // Chưa đăng nhập thì hiển thị Login
  if (!admin) {
    return <Login onLogin={handleLogin} />;
  }

  // Đã đăng nhập thì hiển thị Dashboard
  return (
    <Dashboard
      activePage={activePage}
      setActivePage={setActivePage}
      admin={admin}
      onLogout={handleLogout}
    />
  );
}

export default App;
