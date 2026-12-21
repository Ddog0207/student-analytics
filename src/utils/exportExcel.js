
export async function exportExcel() {
  try {
    const response = await fetch(
      "http://localhost:5000/api/export/excel"
    );

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(
        result.message || "Không thể xuất file Excel."
      );
    }

    const blob = await response.blob();

    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "Student_Analytics_Report.xlsx";

    document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(url);

    alert("Xuất báo cáo Excel thành công!");

  } catch (error) {
    console.error("Lỗi xuất Excel:", error);
    alert(error.message);
  }
}
