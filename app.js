const express = require("express");
const bodyParser = require("body-parser");
const mysql = require("mysql2");
const session = require("express-session");
const app = express();
const port = 3000;

// DB Connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "threat_report_db",
});

db.connect((err) => {
  if (err) throw err;
  console.log("MySQL Connected!");
});

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

app.use(
  session({
    secret: "simple_admin_auth",
    resave: false,
    saveUninitialized: true,
  })
);

// Home Page
app.get("/", (req, res) => {
  res.render("index");
});

// Submit Threat
app.post("/submit", (req, res) => {
  const { name, email, location, category, description, number } = req.body;

  db.query(
    "INSERT INTO users (name, email, location) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE name = VALUES(name), location = VALUES(location)",
    [name, email, location],
    (err, result) => {
      if (err) throw err;
      const userId = result.insertId || result.insertId === 0 ? result.insertId : null;

      db.query(
        "INSERT INTO threats (user_id, category, description, location, number) VALUES (?, ?, ?, ?, ?)",
        [userId, category, description, location, number],
        (err2) => {
          if (err2) throw err2;
          res.send("<h2>Threat Report Submitted Successfully!</h2><a href='/'>Back</a>");
        }
      );
    }
  );
});

// Admin Login Page
app.get("/admin-login", (req, res) => {
  res.render("login");
});

// Handle Login
app.post("/admin-login", (req, res) => {
  const { email, password } = req.body;

  if (email === "admin@gmail.com" && password === "admin123") {
    req.session.admin = true;
    res.redirect("/admin");
  } else {
    res.send("<h3>Invalid Credentials</h3><a href='/admin-login'>Try Again</a>");
  }
});

// Protected Admin Page
app.get("/admin", (req, res) => {
  if (!req.session.admin) return res.redirect("/admin-login");

  db.query(
    `SELECT t.threat_id, u.name, u.email, t.category, t.description,
            t.location, t.number, t.status,
            DATE_FORMAT(t.report_time, '%d-%m-%Y %h:%i %p') AS formatted_time
     FROM threats t
     JOIN users u ON t.user_id = u.user_id
     ORDER BY t.threat_id DESC`,
    (err, results) => {
      if (err) throw err;
      res.render("admin", { data: results });
    }
  );
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/admin-login");
});

// Start Server
app.listen(port, () =>
  console.log(`Server running at http://localhost:${port}`)
);
