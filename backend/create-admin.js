
const bcrypt = require("bcryptjs");
const readline = require("readline");
const db = require("./db");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function createAdmin() {
  try {
    const hoTen = await new Promise(resolve =>
      rl.question("Nhap ho ten Admin: ", resolve)
    );

    const email = await new Promise(resolve =>
      rl.question("Nhap email Admin: ", resolve)
    );

    const matKhau = await new Promise(resolve =>
      rl.question("Nhap mat khau Admin: ", resolve)
    );

    if (!hoTen.trim() || !email.trim() || matKhau.length < 8) {
      throw new Error("Thong tin khong hop le. Mat khau can it nhat 8 ky tu.");
    }

    const [existing] = await db.query(
      "SELECT id FROM tai_khoan_admin WHERE email = ?",
      [email.trim()]
    );

    if (existing.length > 0) {
      throw new Error("Email nay da ton tai!");
    }

    const hash = await bcrypt.hash(matKhau, 10);

    await db.query(
      `INSERT INTO tai_khoan_admin
       (ho_ten, email, mat_khau, vai_tro)
       VALUES (?, ?, ?, 'ADMIN')`,
      [hoTen.trim(), email.trim(), hash]
    );

    console.log("Da tao tai khoan Admin thanh cong!");
  } catch (error) {
    console.error("Loi:", error.message);
  } finally {
    rl.close();
    await db.end();
  }
}

createAdmin();
