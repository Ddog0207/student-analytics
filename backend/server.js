
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const db = require("./db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// 1. Trang kiểm tra Backend
app.get("/", (req, res) => {
  res.send("Student Analytics Backend is running!");
});

// 2. Kiểm tra Backend
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Backend hoạt động bình thường!"
  });
});

// 3. Kiểm tra kết nối MySQL
app.get("/api/db-test", async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT DATABASE() AS databaseName"
    );

    res.json({
      success: true,
      message: "Kết nối MySQL thành công!",
      database: rows[0].databaseName
    });
  } catch (error) {
    console.error("Lỗi MySQL:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể kết nối MySQL!",
      error: error.message
    });
  }
});

// 4. API LẤY DANH SÁCH SINH VIÊN
app.get("/api/students", async (req, res) => {
  try {
    const sql = `
      SELECT
        sv.ma_sv AS id,
        sv.ho_ten AS name,
        sv.email AS email,
        l.ma_lop AS class,
        k.ten_khoa AS faculty
      FROM sinh_vien sv
      LEFT JOIN lop l
        ON sv.lop_id = l.id
      LEFT JOIN khoa k
        ON l.khoa_id = k.id
      ORDER BY sv.ma_sv ASC
    `;

    const [rows] = await db.query(sql);

    res.json({
      success: true,
      count: rows.length,
      data: rows
    });

  } catch (error) {
    console.error("Lỗi lấy sinh viên:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách sinh viên!",
      error: error.message
    });
  }
});

// 5. API THÊM SINH VIÊN VÀO MYSQL
app.post("/api/students", async (req, res) => {
  try {
    const { id, name, email, className } = req.body;

    // Kiểm tra dữ liệu đầu vào
    if (!id || !name || !className) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập mã sinh viên, họ tên và lớp!"
      });
    }

    // Kiểm tra lớp có tồn tại không
    const [classes] = await db.query(
      "SELECT id FROM lop WHERE ma_lop = ?",
      [className]
    );

    if (classes.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Lớp học không tồn tại trong MySQL!"
      });
    }

    // Thêm sinh viên
    await db.query(
      `INSERT INTO sinh_vien
       (ma_sv, ho_ten, email, lop_id)
       VALUES (?, ?, ?, ?)`,
      [
        id.trim(),
        name.trim(),
        email || null,
        classes[0].id
      ]
    );

    res.status(201).json({
      success: true,
      message: "Thêm sinh viên thành công!"
    });

  } catch (error) {
    console.error("Lỗi thêm sinh viên:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Mã sinh viên đã tồn tại!"
      });
    }

    res.status(500).json({
      success: false,
      message: "Không thể thêm sinh viên!",
      error: error.message
    });
  }
});

// 6. API LẤY KẾT QUẢ HỌC TẬP
app.get("/api/results", async (req, res) => {
  try {
    const sql = `
      SELECT
        kq.id,
        sv.ma_sv AS studentId,
        sv.ho_ten AS studentName,
        l.ma_lop AS className,
        mh.ten_mon AS subject,
        hk.ten_hoc_ky AS semester,
        hk.nam_hoc AS academicYear,

        kq.diem_chuyen_can AS attendance,
        kq.diem_bai_tap AS homework,
        kq.diem_quiz AS quiz,
        kq.diem_giua_ky AS midterm,
        kq.diem_cuoi_ky AS final,
        kq.diem_tong AS total,
        kq.xep_loai AS grade,
        kq.ket_qua AS status

      FROM ket_qua kq

      JOIN sinh_vien sv
        ON kq.sinh_vien_id = sv.id

      LEFT JOIN lop l
        ON sv.lop_id = l.id

      JOIN mon_hoc mh
        ON kq.mon_hoc_id = mh.id

      JOIN hoc_ky hk
        ON kq.hoc_ky_id = hk.id

      ORDER BY sv.ma_sv ASC
    `;

    const [rows] = await db.query(sql);

    res.json({
      success: true,
      count: rows.length,
      data: rows
    });

  } catch (error) {
    console.error("Lỗi lấy kết quả học tập:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể lấy kết quả học tập!",
      error: error.message
    });
  }
});


app.get("/api/analytics", async (req, res) => {
  try {
    // Nhận bộ lọc từ Frontend
    const semesterId = req.query.semesterId
      ? Number(req.query.semesterId)
      : null;

    const subjectId = req.query.subjectId
      ? Number(req.query.subjectId)
      : null;

    // Kiểm tra dữ liệu bộ lọc
    if (
      (semesterId !== null && !Number.isInteger(semesterId)) ||
      (subjectId !== null && !Number.isInteger(subjectId))
    ) {
      return res.status(400).json({
        success: false,
        message: "Mã học kỳ hoặc môn học không hợp lệ!"
      });
    }

    // Điều kiện lọc dùng chung cho các truy vấn kết quả
    const filterSQL = `
      WHERE (? IS NULL OR kq.hoc_ky_id = ?)
        AND (? IS NULL OR kq.mon_hoc_id = ?)
    `;

    const filterParams = [
      semesterId,
      semesterId,
      subjectId,
      subjectId
    ];

    // 1. Tổng số sinh viên toàn hệ thống
    const [studentRows] = await db.query(`
      SELECT COUNT(*) AS totalStudents
      FROM sinh_vien
    `);

    // 2. Điểm trung bình và tỷ lệ đạt
    const [summaryRows] = await db.query(
      `
      SELECT
        COUNT(*) AS totalResults,
        ROUND(AVG(kq.diem_tong), 2) AS averageScore,
        SUM(
          CASE WHEN kq.ket_qua = 'Đạt' THEN 1 ELSE 0 END
        ) AS passed
      FROM ket_qua kq
      ${filterSQL}
      `,
      filterParams
    );

    // 3. Phân loại học lực
    const [gradeRows] = await db.query(
      `
      SELECT
        kq.xep_loai AS name,
        COUNT(*) AS total
      FROM ket_qua kq
      ${filterSQL}
      GROUP BY kq.xep_loai
      `,
      filterParams
    );

    // 4. Điểm trung bình theo môn học
    const [subjectRows] = await db.query(
      `
      SELECT
        mh.ten_mon AS name,
        ROUND(AVG(kq.diem_tong), 2) AS average
      FROM ket_qua kq
      JOIN mon_hoc mh ON kq.mon_hoc_id = mh.id
      ${filterSQL}
      GROUP BY mh.id, mh.ten_mon
      ORDER BY mh.ten_mon
      `,
      filterParams
    );

    // 5. Thời gian tự học và điểm trung bình
    const [studyRows] = await db.query(
      `
      SELECT
        CASE
          WHEN sv.gio_tu_hoc_moi_ngay < 1 THEN 'Dưới 1 giờ'
          WHEN sv.gio_tu_hoc_moi_ngay < 2 THEN '1 - 2 giờ'
          WHEN sv.gio_tu_hoc_moi_ngay < 3 THEN '2 - 3 giờ'
          ELSE 'Trên 3 giờ'
        END AS hours,
        ROUND(AVG(kq.diem_tong), 2) AS score,
        MIN(sv.gio_tu_hoc_moi_ngay) AS sortValue
      FROM sinh_vien sv
      JOIN ket_qua kq ON sv.id = kq.sinh_vien_id
      ${filterSQL}
      GROUP BY hours
      ORDER BY sortValue
      `,
      filterParams
    );

    // 6. Tỷ lệ chuyên cần và điểm trung bình
    const [attendanceRows] = await db.query(
      `
      SELECT
        CASE
          WHEN sv.ty_le_chuyen_can < 70 THEN 'Dưới 70%'
          WHEN sv.ty_le_chuyen_can < 80 THEN '70 - 80%'
          WHEN sv.ty_le_chuyen_can < 90 THEN '80 - 90%'
          ELSE 'Trên 90%'
        END AS attendance,
        ROUND(AVG(kq.diem_tong), 2) AS score,
        MIN(sv.ty_le_chuyen_can) AS sortValue
      FROM sinh_vien sv
      JOIN ket_qua kq ON sv.id = kq.sinh_vien_id
      ${filterSQL}
      GROUP BY attendance
      ORDER BY sortValue
      `,
      filterParams
    );

    // 7. Số buổi nghỉ và điểm trung bình
    const [absenceRows] = await db.query(
      `
      SELECT
        CASE
          WHEN sv.so_buoi_nghi <= 2 THEN '0 - 2 buổi'
          WHEN sv.so_buoi_nghi <= 5 THEN '3 - 5 buổi'
          ELSE 'Trên 5 buổi'
        END AS absences,
        ROUND(AVG(kq.diem_tong), 2) AS score,
        MIN(sv.so_buoi_nghi) AS sortValue
      FROM sinh_vien sv
      JOIN ket_qua kq ON sv.id = kq.sinh_vien_id
      ${filterSQL}
      GROUP BY absences
      ORDER BY sortValue
      `,
      filterParams
    );

    // Tổng hợp kết quả
    const summary = summaryRows[0];
    const totalResults = Number(summary.totalResults || 0);
    const passed = Number(summary.passed || 0);

    const gradeColors = {
      "Giỏi": "#7557D9",
      "Khá": "#A58BEF",
      "Trung bình": "#D3C5F5",
      "Yếu": "#F2A6B3"
    };

    const gradeDistribution = gradeRows.map((item) => ({
      name: item.name,
      count: Number(item.total),
      value: totalResults
        ? Number(
            (Number(item.total) / totalResults * 100).toFixed(1)
          )
        : 0,
      color: gradeColors[item.name] || "#999999"
    }));

    res.json({
      success: true,
      data: {
        totalStudents: Number(studentRows[0].totalStudents),
        totalResults,
        averageScore: Number(summary.averageScore || 0),
        passRate: totalResults
          ? Number((passed / totalResults * 100).toFixed(1))
          : 0,
        passed,
        failed: totalResults - passed,

        gradeData: gradeDistribution,

        subjectData: subjectRows.map((item) => ({
          name: item.name,
          average: Number(item.average || 0)
        })),

        studyData: studyRows.map((item) => ({
          hours: item.hours,
          score: Number(item.score || 0)
        })),

        attendanceData: attendanceRows.map((item) => ({
          attendance: item.attendance,
          score: Number(item.score || 0)
        })),

        absenceData: absenceRows.map((item) => ({
          absences: item.absences,
          score: Number(item.score || 0)
        }))
      }
    });

  } catch (error) {
    console.error("Lỗi phân tích dữ liệu:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể phân tích dữ liệu!",
      error: error.message
    });
  }
});

// 7. API CANH BAO HOC TAP
app.get("/api/alerts", async (req, res) => {
  try {
    // Lấy thông tin sinh viên và điểm trung bình từ MySQL
    const sql = `
      SELECT
        sv.ma_sv AS id,
        sv.ho_ten AS name,
        l.ma_lop AS className,
        score.averageScore AS average,
        COALESCE(sv.ty_le_chuyen_can, 0) AS attendance,
        COALESCE(sv.so_buoi_nghi, 0) AS absences,
        COALESCE(sv.so_bai_nop_muon, 0) AS lateAssignments

      FROM sinh_vien sv

      LEFT JOIN lop l
        ON sv.lop_id = l.id

      LEFT JOIN (
        SELECT
          sinh_vien_id,
          AVG(diem_tong) AS averageScore
        FROM ket_qua
        GROUP BY sinh_vien_id
      ) score
        ON sv.id = score.sinh_vien_id

      ORDER BY sv.ma_sv ASC
    `;

    const [rows] = await db.query(sql);

    // Tính điểm nguy cơ cho từng sinh viên
    const data = rows.map((student) => {
      const average =
        student.average === null
          ? null
          : Number(student.average);

      const attendance = Number(student.attendance);
      const absences = Number(student.absences);
      const lateAssignments = Number(student.lateAssignments);

      // Chưa có điểm thì chưa đủ dữ liệu đánh giá
      if (average === null) {
        return {
          ...student,
          average: null,
          attendance,
          absences,
          lateAssignments,
          riskScore: null,
          riskLevel: "Chưa đủ dữ liệu",
          reasons: ["Sinh viên chưa có kết quả học tập"]
        };
      }

      let score = 0;
      const reasons = [];

      // 1. Đánh giá điểm trung bình
      if (average < 4) {
        score += 40;
        reasons.push("Điểm trung bình dưới 4");
      } else if (average < 5) {
        score += 25;
        reasons.push("Điểm trung bình dưới 5");
      } else if (average < 6) {
        score += 15;
        reasons.push("Điểm trung bình dưới 6");
      }

      // 2. Đánh giá chuyên cần
      if (attendance < 70) {
        score += 30;
        reasons.push("Chuyên cần dưới 70%");
      } else if (attendance < 80) {
        score += 20;
        reasons.push("Chuyên cần dưới 80%");
      } else if (attendance < 90) {
        score += 10;
        reasons.push("Chuyên cần dưới 90%");
      }

      // 3. Đánh giá số buổi nghỉ
      if (absences >= 6) {
        score += 20;
        reasons.push("Nghỉ học từ 6 buổi trở lên");
      } else if (absences >= 4) {
        score += 12;
        reasons.push("Số buổi nghỉ từ 4 đến 5");
      } else if (absences >= 2) {
        score += 5;
        reasons.push("Có từ 2 buổi nghỉ học");
      }

      // 4. Đánh giá bài tập nộp muộn
      if (lateAssignments >= 4) {
        score += 10;
        reasons.push("Nộp bài muộn từ 4 lần trở lên");
      } else if (lateAssignments >= 2) {
        score += 5;
        reasons.push("Có bài tập nộp muộn");
      }

      score = Math.min(score, 100);

      let level = "Thấp";

      if (score >= 60) {
        level = "Cao";
      } else if (score >= 35) {
        level = "Trung bình";
      }

      return {
        ...student,
        average,
        attendance,
        absences,
        lateAssignments,
        riskScore: score,
        riskLevel: level,
        reasons
      };
    });

    // Thống kê số lượng theo mức nguy cơ
    const summary = {
      totalStudents: data.length,
      high: data.filter(
        (item) => item.riskLevel === "Cao"
      ).length,
      medium: data.filter(
        (item) => item.riskLevel === "Trung bình"
      ).length,
      low: data.filter(
        (item) => item.riskLevel === "Thấp"
      ).length,
      insufficient: data.filter(
        (item) => item.riskLevel === "Chưa đủ dữ liệu"
      ).length
    };

    res.json({
      success: true,
      summary,
      data
    });

  } catch (error) {
    console.error("Lỗi cảnh báo học tập:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể lấy dữ liệu cảnh báo học tập!",
      error: error.message
    });
  }
});

// 8. API TONG QUAN DASHBOARD
app.get("/api/dashboard", async (req, res) => {
  try {
    // 1. TONG SO SINH VIEN
    const [studentCountRows] = await db.query(`
      SELECT COUNT(*) AS totalStudents
      FROM sinh_vien
    `);

    // 2. THONG KE DIEM VA TY LE DAT
    const [summaryRows] = await db.query(`
      SELECT
        COUNT(*) AS totalResults,
        ROUND(AVG(diem_tong), 2) AS averageScore,
        SUM(
          CASE WHEN ket_qua = 'Đạt' THEN 1 ELSE 0 END
        ) AS passed
      FROM ket_qua
    `);

    const summary = summaryRows[0];
    const totalResults = Number(summary.totalResults || 0);
    const passed = Number(summary.passed || 0);

    // 3. THONG KE XEP LOAI
    const [gradeRows] = await db.query(`
      SELECT xep_loai AS name, COUNT(*) AS total
      FROM ket_qua
      GROUP BY xep_loai
    `);

    const colors = {
      "Giỏi": "#7557D9",
      "Khá": "#A58BEF",
      "Trung bình": "#D3C5F5",
      "Yếu": "#F2A6B3"
    };

    const gradeData = gradeRows.map((item) => ({
      name: item.name,
      value: totalResults
        ? Number((Number(item.total) / totalResults * 100).toFixed(1))
        : 0,
      color: colors[item.name] || "#999999"
    }));

    // 4. DIEM TRUNG BINH THEO MON HOC
    const [subjectRows] = await db.query(`
      SELECT
        mh.ma_mon AS code,
        mh.ten_mon AS name,
        ROUND(AVG(kq.diem_tong), 2) AS average
      FROM ket_qua kq
      JOIN mon_hoc mh ON kq.mon_hoc_id = mh.id
      GROUP BY mh.id, mh.ma_mon, mh.ten_mon
      ORDER BY mh.ten_mon
    `);

    // 5. DANH SACH SINH VIEN TIEU BIEU
    const [studentRows] = await db.query(`
      SELECT
        sv.ma_sv AS id,
        sv.ho_ten AS name,
        l.ma_lop AS class,
        ROUND(AVG(kq.diem_tong), 2) AS score
      FROM sinh_vien sv
      LEFT JOIN lop l ON sv.lop_id = l.id
      JOIN ket_qua kq ON sv.id = kq.sinh_vien_id
      GROUP BY sv.id, sv.ma_sv, sv.ho_ten, l.ma_lop
      ORDER BY score DESC
      LIMIT 5
    `);

    const topStudents = studentRows.map((student) => {
      const score = Number(student.score);

      let status = "Yếu";

      if (score >= 8) {
        status = "Giỏi";
      } else if (score >= 6.5) {
        status = "Khá";
      } else if (score >= 5) {
        status = "Trung bình";
      }

      return {
        ...student,
        score,
        status
      };
    });

    // 6. DEM SINH VIEN CAN CHU Y
    const [riskRows] = await db.query(`
      SELECT
        sv.id,
        AVG(kq.diem_tong) AS averageScore,
        COALESCE(sv.ty_le_chuyen_can, 0) AS attendance,
        COALESCE(sv.so_buoi_nghi, 0) AS absences,
        COALESCE(sv.so_bai_nop_muon, 0) AS lateAssignments
      FROM sinh_vien sv
      LEFT JOIN ket_qua kq ON sv.id = kq.sinh_vien_id
      GROUP BY sv.id,
        sv.ty_le_chuyen_can,
        sv.so_buoi_nghi,
        sv.so_bai_nop_muon
    `);

    let attentionStudents = 0;

    riskRows.forEach((student) => {
      if (student.averageScore === null) return;

      const average = Number(student.averageScore);
      const attendance = Number(student.attendance);
      const absences = Number(student.absences);
      const late = Number(student.lateAssignments);

      let riskScore = 0;

      if (average < 4) riskScore += 40;
      else if (average < 5) riskScore += 25;
      else if (average < 6) riskScore += 15;

      if (attendance < 70) riskScore += 30;
      else if (attendance < 80) riskScore += 20;
      else if (attendance < 90) riskScore += 10;

      if (absences >= 6) riskScore += 20;
      else if (absences >= 4) riskScore += 12;
      else if (absences >= 2) riskScore += 5;

      if (late >= 4) riskScore += 10;
      else if (late >= 2) riskScore += 5;

      if (riskScore >= 35) {
        attentionStudents++;
      }
    });

    // 7. TRA DU LIEU CHO REACT
    res.json({
      success: true,
      data: {
        totalStudents: Number(studentCountRows[0].totalStudents),
        averageScore: Number(summary.averageScore || 0),
        passRate: totalResults
          ? Number((passed / totalResults * 100).toFixed(1))
          : 0,
        attentionStudents,
        gradeData,
        subjectData: subjectRows.map((item) => ({
          name: item.name,
          average: Number(item.average || 0)
        })),
        students: topStudents
      }
    });

  } catch (error) {
    console.error("Lỗi Dashboard:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể tải dữ liệu tổng quan!",
      error: error.message
    });
  }
});

// 9. API LAY DANH SACH DE NHAP DIEM
app.get("/api/result-options", async (req, res) => {
  try {
    const [students] = await db.query(`
      SELECT id, ma_sv AS code, ho_ten AS name
      FROM sinh_vien
      ORDER BY ma_sv
    `);

    const [subjects] = await db.query(`
      SELECT id, ma_mon AS code, ten_mon AS name
      FROM mon_hoc
      ORDER BY ten_mon
    `);

    const [semesters] = await db.query(`
      SELECT id, ma_hoc_ky AS code, ten_hoc_ky AS name, nam_hoc AS academicYear
      FROM hoc_ky
      ORDER BY id DESC
    `);

    res.json({
      success: true,
      students,
      subjects,
      semesters
    });

  } catch (error) {
    console.error("Loi lay danh sach nhap diem:", error.message);

    res.status(500).json({
      success: false,
      message: "Khong the lay danh sach nhap diem!",
      error: error.message
    });
  }
});


// 10. API THEM KET QUA HOC TAP
app.post("/api/results", async (req, res) => {
  try {
    const {
      studentId,
      subjectId,
      semesterId,
      attendance,
      homework,
      quiz,
      midterm,
      final
    } = req.body;

    // Kiem tra ma sinh vien, mon hoc va hoc ky
    const student = Number(studentId);
    const subject = Number(subjectId);
    const semester = Number(semesterId);

    if (
      !Number.isInteger(student) ||
      !Number.isInteger(subject) ||
      !Number.isInteger(semester) ||
      student <= 0 ||
      subject <= 0 ||
      semester <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui long chon sinh vien, mon hoc va hoc ky!"
      });
    }

    // Kiem tra diem tu 0 den 10
    const scores = {
      attendance: Number(attendance),
      homework: Number(homework),
      quiz: Number(quiz),
      midterm: Number(midterm),
      final: Number(final)
    };

    const invalidScore = Object.values(scores).some(
      (value) => !Number.isFinite(value) || value < 0 || value > 10
    );

    if (invalidScore) {
      return res.status(400).json({
        success: false,
        message: "Tat ca cac cot diem phai tu 0 den 10!"
      });
    }

    // TINH DIEM TONG
    const total = Number((
      scores.attendance * 0.1 +
      scores.homework * 0.1 +
      scores.quiz * 0.1 +
      scores.midterm * 0.2 +
      scores.final * 0.5
    ).toFixed(2));

    // XEP LOAI
    let grade = "Yếu";

    if (total >= 8) {
      grade = "Giỏi";
    } else if (total >= 6.5) {
      grade = "Khá";
    } else if (total >= 5) {
      grade = "Trung bình";
    }

    const status = total >= 4 ? "Đạt" : "Không đạt";

    // LUU VAO MYSQL
    const [result] = await db.query(
      `INSERT INTO ket_qua (
        sinh_vien_id,
        mon_hoc_id,
        hoc_ky_id,
        diem_chuyen_can,
        diem_bai_tap,
        diem_quiz,
        diem_giua_ky,
        diem_cuoi_ky,
        diem_tong,
        xep_loai,
        ket_qua
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        student,
        subject,
        semester,
        scores.attendance,
        scores.homework,
        scores.quiz,
        scores.midterm,
        scores.final,
        total,
        grade,
        status
      ]
    );

    res.status(201).json({
      success: true,
      message: "Them ket qua hoc tap thanh cong!",
      data: {
        id: result.insertId,
        total,
        grade,
        status
      }
    });

  } catch (error) {
    console.error("Loi them ket qua:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Sinh vien da co ket qua mon hoc nay trong hoc ky da chon!"
      });
    }

    res.status(500).json({
      success: false,
      message: "Khong the them ket qua hoc tap!",
      error: error.message
    });
  }
});

// 11. API CAP NHAT KET QUA HOC TAP
app.put("/api/results/:id", async (req, res) => {
  try {
    const resultId = Number(req.params.id);

    if (!Number.isInteger(resultId) || resultId <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID kết quả không hợp lệ!"
      });
    }

    const {
      attendance,
      homework,
      quiz,
      midterm,
      final
    } = req.body;

    const scores = [
      attendance,
      homework,
      quiz,
      midterm,
      final
    ];

    // KIEM TRA DU LIEU DIEM
    const invalidScore = scores.some((value) =>
      value === "" ||
      value === null ||
      value === undefined ||
      !Number.isFinite(Number(value)) ||
      Number(value) < 0 ||
      Number(value) > 10
    );

    if (invalidScore) {
      return res.status(400).json({
        success: false,
        message: "Điểm phải nằm trong khoảng từ 0 đến 10!"
      });
    }

    // KIEM TRA KET QUA CO TON TAI
    const [existing] = await db.query(
      "SELECT id FROM ket_qua WHERE id = ?",
      [resultId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy kết quả cần sửa!"
      });
    }

    // CHUYEN SANG KIEU SO
    const a = Number(attendance);
    const h = Number(homework);
    const q = Number(quiz);
    const m = Number(midterm);
    const f = Number(final);

    // TINH LAI DIEM TONG
    const total = Number((
      a * 0.1 +
      h * 0.1 +
      q * 0.1 +
      m * 0.2 +
      f * 0.5
    ).toFixed(2));

    // XEP LOAI
    let grade = "Yếu";

    if (total >= 8) {
      grade = "Giỏi";
    } else if (total >= 6.5) {
      grade = "Khá";
    } else if (total >= 5) {
      grade = "Trung bình";
    }

    const status = total >= 4 ? "Đạt" : "Không đạt";

    // CAP NHAT MYSQL
    await db.query(
      `UPDATE ket_qua SET
        diem_chuyen_can = ?,
        diem_bai_tap = ?,
        diem_quiz = ?,
        diem_giua_ky = ?,
        diem_cuoi_ky = ?,
        diem_tong = ?,
        xep_loai = ?,
        ket_qua = ?
      WHERE id = ?`,
      [
        a, h, q, m, f,
        total, grade, status, resultId
      ]
    );

    res.json({
      success: true,
      message: "Cập nhật điểm thành công!",
      data: {
        id: resultId,
        total,
        grade,
        status
      }
    });

  } catch (error) {
    console.error("Lỗi cập nhật điểm:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể cập nhật điểm!",
      error: error.message
    });
  }
});

// 12. API XOA KET QUA HOC TAP
app.delete("/api/results/:id", async (req, res) => {
  try {
    const resultId = Number(req.params.id);

    if (!Number.isInteger(resultId) || resultId <= 0) {
      return res.status(400).json({
        success: false,
        message: "ID kết quả không hợp lệ!"
      });
    }

    // KIEM TRA KET QUA TON TAI
    const [existing] = await db.query(
      "SELECT id FROM ket_qua WHERE id = ?",
      [resultId]
    );

    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy kết quả cần xóa!"
      });
    }

    // XOA KET QUA
    await db.query(
      "DELETE FROM ket_qua WHERE id = ?",
      [resultId]
    );

    res.json({
      success: true,
      message: "Xóa kết quả học tập thành công!"
    });

  } catch (error) {
    console.error("Lỗi xóa kết quả:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể xóa kết quả học tập!",
      error: error.message
    });
  }
});

// 13. API XUAT BAO CAO EXCEL
app.get("/api/export/excel", async (req, res) => {
  try {
    // 1. LAY DU LIEU KET QUA HOC TAP
    const [results] = await db.query(`
      SELECT
        sv.ma_sv AS studentId,
        sv.ho_ten AS studentName,
        l.ma_lop AS className,
        mh.ten_mon AS subject,
        hk.ten_hoc_ky AS semester,
        hk.nam_hoc AS academicYear,
        kq.diem_chuyen_can AS attendance,
        kq.diem_bai_tap AS homework,
        kq.diem_quiz AS quiz,
        kq.diem_giua_ky AS midterm,
        kq.diem_cuoi_ky AS final,
        kq.diem_tong AS total,
        kq.xep_loai AS grade,
        kq.ket_qua AS status
      FROM ket_qua kq
      JOIN sinh_vien sv ON kq.sinh_vien_id = sv.id
      LEFT JOIN lop l ON sv.lop_id = l.id
      JOIN mon_hoc mh ON kq.mon_hoc_id = mh.id
      JOIN hoc_ky hk ON kq.hoc_ky_id = hk.id
      ORDER BY sv.ma_sv, mh.ten_mon
    `);

    // 2. LAY THONG KE TONG QUAN
    const [studentRows] = await db.query(`
      SELECT COUNT(*) AS totalStudents
      FROM sinh_vien
    `);

    const [summaryRows] = await db.query(`
      SELECT
        COUNT(*) AS totalResults,
        ROUND(AVG(diem_tong), 2) AS averageScore,
        SUM(CASE WHEN ket_qua = 'Đạt' THEN 1 ELSE 0 END) AS passed,
        SUM(CASE WHEN ket_qua = 'Không đạt' THEN 1 ELSE 0 END) AS failed
      FROM ket_qua
    `);

    const [gradeRows] = await db.query(`
      SELECT
        xep_loai AS grade,
        COUNT(*) AS total
      FROM ket_qua
      GROUP BY xep_loai
    `);

    const totalStudents = Number(studentRows[0].totalStudents);
    const summary = summaryRows[0];

    const totalResults = Number(summary.totalResults || 0);
    const passed = Number(summary.passed || 0);
    const failed = Number(summary.failed || 0);
    const averageScore = Number(summary.averageScore || 0);

    const passRate = totalResults
      ? Number((passed / totalResults * 100).toFixed(2))
      : 0;

    // 3. TAO FILE EXCEL
    const workbook = new ExcelJS.Workbook();

    workbook.creator = "Student Analytics System";
    workbook.created = new Date();

    // ===================================
    // SHEET 1: KET QUA HOC TAP
    // ===================================

    const resultSheet = workbook.addWorksheet(
      "Ket qua hoc tap"
    );

    resultSheet.columns = [
      { header: "Mã sinh viên", key: "studentId", width: 16 },
      { header: "Họ và tên", key: "studentName", width: 25 },
      { header: "Lớp", key: "className", width: 14 },
      { header: "Môn học", key: "subject", width: 22 },
      { header: "Học kỳ", key: "semester", width: 16 },
      { header: "Năm học", key: "academicYear", width: 16 },
      { header: "Chuyên cần", key: "attendance", width: 14 },
      { header: "Bài tập", key: "homework", width: 12 },
      { header: "Quiz", key: "quiz", width: 12 },
      { header: "Giữa kỳ", key: "midterm", width: 12 },
      { header: "Cuối kỳ", key: "final", width: 12 },
      { header: "Điểm tổng", key: "total", width: 13 },
      { header: "Xếp loại", key: "grade", width: 16 },
      { header: "Kết quả", key: "status", width: 16 }
    ];

    // DINH DANG TIEU DE
    const resultHeader = resultSheet.getRow(1);

    resultHeader.height = 28;
    resultHeader.eachCell((cell) => {
      cell.font = {
        bold: true,
        color: { argb: "FFFFFFFF" },
        size: 11
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF7557D9" }
      };

      cell.alignment = {
        vertical: "middle",
        horizontal: "center"
      };
    });

    // THEM DU LIEU
    results.forEach((item) => {
      const row = resultSheet.addRow({
        ...item,
        attendance: Number(item.attendance),
        homework: Number(item.homework),
        quiz: Number(item.quiz),
        midterm: Number(item.midterm),
        final: Number(item.final),
        total: Number(item.total)
      });

      row.eachCell((cell) => {
        cell.alignment = {
          vertical: "middle",
          horizontal: "center"
        };
      });

      row.getCell(12).numFmt = "0.00";
      row.getCell(7).numFmt = "0.00";
      row.getCell(8).numFmt = "0.00";
      row.getCell(9).numFmt = "0.00";
      row.getCell(10).numFmt = "0.00";
      row.getCell(11).numFmt = "0.00";
    });

    resultSheet.autoFilter = {
      from: "A1",
      to: "N1"
    };

    resultSheet.views = [
      { state: "frozen", ySplit: 1 }
    ];

    // ===================================
    // SHEET 2: THONG KE
    // ===================================

    const statsSheet = workbook.addWorksheet("Thong ke");

    statsSheet.columns = [
      { header: "Chỉ số thống kê", key: "label", width: 32 },
      { header: "Giá trị", key: "value", width: 22 }
    ];

    statsSheet.mergeCells("A1:B1");
    statsSheet.getCell("A1").value =
      "BÁO CÁO PHÂN TÍCH KẾT QUẢ HỌC TẬP";

    statsSheet.getCell("A1").font = {
      bold: true,
      size: 15,
      color: { argb: "FF7557D9" }
    };

    statsSheet.getCell("A1").alignment = {
      horizontal: "center",
      vertical: "middle"
    };

    statsSheet.getRow(1).height = 32;

    const statsHeader = statsSheet.getRow(3);

    statsHeader.getCell(1).value = "Chỉ số thống kê";
    statsHeader.getCell(2).value = "Giá trị";

    statsHeader.eachCell((cell) => {
      cell.font = {
        bold: true,
        color: { argb: "FFFFFFFF" }
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF7557D9" }
      };
    });

    const stats = [
      { label: "Tổng số sinh viên", value: totalStudents },
      { label: "Tổng số kết quả học tập", value: totalResults },
      { label: "Điểm trung bình", value: averageScore },
      { label: "Số lượt đạt", value: passed },
      { label: "Số lượt không đạt", value: failed },
      { label: "Tỷ lệ đạt (%)", value: passRate }
    ];

    stats.forEach((item) => {
      statsSheet.addRow(item);
    });

    statsSheet.addRow({});
    statsSheet.addRow({
      label: "PHÂN LOẠI HỌC LỰC",
      value: "SỐ LƯỢNG"
    });

    const gradeHeader = statsSheet.lastRow;

    gradeHeader.eachCell((cell) => {
      cell.font = {
        bold: true,
        color: { argb: "FFFFFFFF" }
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FF7557D9" }
      };
    });

    gradeRows.forEach((item) => {
      statsSheet.addRow({
        label: item.grade,
        value: Number(item.total)
      });
    });

    statsSheet.addRow({});
    statsSheet.addRow({
      label: "Ngày xuất báo cáo",
      value: new Date().toLocaleDateString("vi-VN")
    });

    statsSheet.eachRow((row, rowNumber) => {
      if (rowNumber > 3) {
        row.eachCell((cell) => {
          cell.alignment = {
            vertical: "middle"
          };
        });
      }
    });

    // 4. TRA FILE EXCEL VE TRINH DUYET
    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
      "Content-Disposition",
      'attachment; filename="Student_Analytics_Report.xlsx"'
    );

    res.setHeader("Content-Length", buffer.length);

    res.send(Buffer.from(buffer));

  } catch (error) {
    console.error("Lỗi xuất Excel:", error.message);

    res.status(500).json({
      success: false,
      message: "Không thể xuất báo cáo Excel!",
      error: error.message
    });
  }
});

// ===============================
// API ĐĂNG NHẬP QUẢN TRỊ VIÊN
// ===============================
app.post("/api/admin/login", async (req, res) => {
  try {
    const { email, matKhau } = req.body;

    if (!email || !matKhau) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập email và mật khẩu!"
      });
    }

    const [admins] = await db.query(
      `SELECT * FROM tai_khoan_admin
       WHERE LOWER(email) = LOWER(?)`,
      [email.trim()]
    );

    if (admins.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không chính xác!"
      });
    }

    const admin = admins[0];

    const isMatch = await bcrypt.compare(
      matKhau,
      admin.mat_khau
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Email hoặc mật khẩu không chính xác!"
      });
    }

    const token = jwt.sign(
      {
        id: admin.id,
        email: admin.email,
        role: admin.vai_tro
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    return res.json({
      success: true,
      message: "Đăng nhập thành công!",
      token,
      admin: {
        id: admin.id,
        hoTen: admin.ho_ten,
        email: admin.email,
        vaiTro: admin.vai_tro
      }
    });

  } catch (error) {
    console.error("Lỗi đăng nhập Admin:", error);

    return res.status(500).json({
      success: false,
      message: "Lỗi máy chủ khi đăng nhập!"
    });
  }
});

// KHỞI ĐỘNG BACKEND
app.listen(PORT, () => {
  console.log("--------------------------------");
  console.log("STUDENT ANALYTICS BACKEND");
  console.log(`http://localhost:${PORT}`);
  console.log("--------------------------------");
});
