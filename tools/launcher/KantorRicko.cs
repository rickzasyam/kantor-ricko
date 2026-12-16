// Kantor Ricko Launcher — aplikasi desktop ringan (.exe) bergaya Unlayer Studio.
// Kompilasi tanpa dependensi luar dengan csc.exe bawaan Windows (.NET Framework 4.x).
// Menggantikan 5 shortcut PowerShell di desktop menjadi 1 aplikasi mini + ikon System Tray.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;

namespace KantorRickoLauncher
{
    internal static class Native
    {
        [DllImport("user32.dll")]
        public static extern bool SetProcessDPIAware();

        [DllImport("dwmapi.dll")]
        public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int attrValue, int attrSize);

        [DllImport("user32.dll")]
        public static extern bool SetForegroundWindow(IntPtr hWnd);

        [DllImport("user32.dll")]
        public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

        public static void SetDarkTitleBar(IntPtr hwnd)
        {
            try
            {
                int val = 1;
                // 20 = DWMWA_USE_IMMERSIVE_DARK_MODE (Windows 11 & Win10 2004+)
                DwmSetWindowAttribute(hwnd, 20, ref val, sizeof(int));
            }
            catch { }
        }
    }

    // Palet warna persis mengikuti kantor-3d/web/gaya.css (Unlayer Studio tema gelap)
    internal static class Palet
    {
        public static readonly Color Latar = Color.FromArgb(18, 16, 14);         // #12100e
        public static readonly Color Sisi = Color.FromArgb(22, 20, 18);          // #161412
        public static readonly Color Muka = Color.FromArgb(27, 25, 23);          // #1b1917
        public static readonly Color MukaHover = Color.FromArgb(36, 32, 29);     // #24201d
        public static readonly Color MukaTekan = Color.FromArgb(44, 39, 35);     // #2c2723
        public static readonly Color Masuk = Color.FromArgb(20, 18, 16);         // #141210
        public static readonly Color Garis = Color.FromArgb(43, 39, 36);         // #2b2724
        public static readonly Color Garis2 = Color.FromArgb(62, 56, 51);        // #3e3833
        public static readonly Color Teks = Color.FromArgb(236, 229, 220);       // #ece5dc
        public static readonly Color Teks2 = Color.FromArgb(176, 166, 154);      // #b0a69a
        public static readonly Color Teks3 = Color.FromArgb(140, 131, 120);      // #8c8378
        public static readonly Color Aksen = Color.FromArgb(185, 87, 63);        // #b9573f (terakota Unlayer)
        public static readonly Color AksenHover = Color.FromArgb(168, 77, 55);   // #a84d37
        public static readonly Color AksenTekan = Color.FromArgb(148, 65, 45);
        public static readonly Color Hijau = Color.FromArgb(143, 191, 122);      // #8fbf7a
        public static readonly Color Amber = Color.FromArgb(217, 165, 87);       // #d9a557
        public static readonly Color Merah = Color.FromArgb(240, 113, 120);      // #f07178
    }

    internal class TombolUnlayer : Control
    {
        public bool Utama { get; set; }
        public bool Bahaya { get; set; }
        public string SubTeks { get; set; }

        private bool _hover;
        private bool _tekan;

        public TombolUnlayer()
        {
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
            Cursor = Cursors.Hand;
            Font = new Font("Segoe UI Semibold", 9.5f);
            ForeColor = Palet.Teks;
            Size = new Size(160, 42);
        }

        protected override void OnMouseEnter(EventArgs e) { _hover = true; Invalidate(); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { _hover = false; _tekan = false; Invalidate(); base.OnMouseLeave(e); }
        protected override void OnMouseDown(MouseEventArgs e) { if (e.Button == MouseButtons.Left) { _tekan = true; Invalidate(); } base.OnMouseDown(e); }
        protected override void OnMouseUp(MouseEventArgs e) { _tekan = false; Invalidate(); base.OnMouseUp(e); }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

            Color bg;
            Color border;
            Color fg = Palet.Teks;

            if (!Enabled)
            {
                bg = Palet.Sisi;
                border = Palet.Garis;
                fg = Palet.Teks3;
            }
            else if (Utama)
            {
                bg = _tekan ? Palet.AksenTekan : (_hover ? Palet.AksenHover : Palet.Aksen);
                border = bg;
                fg = Color.White;
            }
            else if (Bahaya)
            {
                bg = _tekan ? Color.FromArgb(62, 28, 30) : (_hover ? Color.FromArgb(52, 24, 26) : Palet.Muka);
                border = _hover ? Color.FromArgb(140, 62, 66) : Palet.Garis;
                fg = Palet.Merah;
            }
            else
            {
                bg = _tekan ? Palet.MukaTekan : (_hover ? Palet.MukaHover : Palet.Muka);
                border = _hover ? Palet.Garis2 : Palet.Garis;
            }

            var rect = new Rectangle(0, 0, Width - 1, Height - 1);
            using (var path = BuatSudutBulat(rect, 8))
            using (var brush = new SolidBrush(bg))
            using (var pen = new Pen(border, 1f))
            {
                g.FillPath(brush, path);
                g.DrawPath(pen, path);
            }

            if (!string.IsNullOrEmpty(SubTeks))
            {
                var rAtas = new Rectangle(12, 6, Width - 24, 19);
                var rBawah = new Rectangle(12, 25, Width - 24, 15);
                TextRenderer.DrawText(g, Text, Font, rAtas, fg, TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
                using (var fSub = new Font("Segoe UI", 8f))
                {
                    TextRenderer.DrawText(g, SubTeks, fSub, rBawah, Enabled ? Palet.Teks3 : Palet.Garis2, TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
                }
            }
            else
            {
                TextRenderer.DrawText(g, Text, Font, rect, fg, TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
            }
        }

        public static GraphicsPath BuatSudutBulat(Rectangle r, int radius)
        {
            int d = radius * 2;
            var p = new GraphicsPath();
            p.AddArc(r.X, r.Y, d, d, 180, 90);
            p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90);
            p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }
    }

    internal class KartuKaryawan : Control
    {
        public string Nama { get; set; }
        public string StatusTeks { get; set; }
        public Color WarnaTitik { get; set; }

        public KartuKaryawan(string nama)
        {
            Nama = nama;
            StatusTeks = "offline";
            WarnaTitik = Palet.Teks3;
            SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true);
            Size = new Size(124, 34);
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;

            var rect = new Rectangle(0, 0, Width - 1, Height - 1);
            using (var path = TombolUnlayer.BuatSudutBulat(rect, 6))
            using (var bg = new SolidBrush(Palet.Muka))
            using (var pen = new Pen(Palet.Garis, 1f))
            {
                g.FillPath(bg, path);
                g.DrawPath(pen, path);
            }

            using (var dot = new SolidBrush(WarnaTitik))
            {
                g.FillEllipse(dot, 10, (Height - 8) / 2, 8, 8);
            }

            using (var fNama = new Font("Segoe UI Semibold", 8.5f))
            using (var fStat = new Font("Segoe UI", 7.5f))
            {
                TextRenderer.DrawText(g, Nama, fNama, new Rectangle(23, 2, Width - 28, 16), Palet.Teks, TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
                TextRenderer.DrawText(g, StatusTeks, fStat, new Rectangle(23, 16, Width - 28, 15), Palet.Teks3, TextFormatFlags.Left | TextFormatFlags.VerticalCenter | TextFormatFlags.EndEllipsis);
            }
        }
    }

    internal class FormUtama : Form
    {
        private readonly string _repoRoot;
        private readonly string _dirKantor;
        private readonly NotifyIcon _tray;
        private readonly System.Windows.Forms.Timer _timerStatus;
        private readonly Dictionary<string, KartuKaryawan> _kartu = new Dictionary<string, KartuKaryawan>();

        private Label _lblStatusPill;
        private Label _lblFooter;
        private TextBox _txtLog;
        private TombolUnlayer _btnBuka3D;
        private TombolUnlayer _btnMulai;
        private TombolUnlayer _btnTutup;
        private TombolUnlayer _btnLihat;
        private TombolUnlayer _btnUpdate;
        private TombolUnlayer _btnBaru;

        private bool _sibuk;
        private bool _keluarBenar;
        private bool _sudahNotifTray;
        private string _urlKantorAktif = "";

        private static readonly string[][] DAFTAR_TIM = new string[][]
        {
            new[] { "pak-asep", "Pak Asep" },
            new[] { "kokom", "Kokom" },
            new[] { "ujang", "Ujang" },
            new[] { "joko", "Joko" },
            new[] { "neneng", "Neneng" },
            new[] { "ayu", "Ayu" }
        };

        public FormUtama(string repoRoot, bool mulaiDiTray)
        {
            _repoRoot = repoRoot;
            _dirKantor = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".kantor-ricko");

            Text = "Kantor Ricko";
            ClientSize = new Size(424, 518);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Palet.Latar;
            ForeColor = Palet.Teks;
            Font = new Font("Segoe UI", 9f);

            Icon appIcon = null;
            try { appIcon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            if (appIcon != null) Icon = appIcon;

            BangunUI(appIcon);

            // System Tray + menu klik kanan
            var menu = new ContextMenuStrip();
            menu.Items.Add("Open Launcher", null, (s, e) => TampilkanJendela());
            menu.Items.Add("Open Kantor 3D (Browser)", null, (s, e) => BukaBrowserKantor());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Start Office", null, (s, e) => JalankanAksi("Start Office", Path.Combine(_repoRoot, "mulai-kantor.ps1"), ""));
            menu.Items.Add("Fresh Start (Reset Chats)", null, (s, e) => KonfirmasiMejaBersih());
            menu.Items.Add("Stop Office", null, (s, e) => JalankanAksi("Stop Office", Path.Combine(_repoRoot, "tutup-kantor.ps1"), ""));
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Show / Hide Terminal", null, (s, e) => JalankanCepat(Path.Combine(_repoRoot, "tampilkan-kantor.ps1"), ""));
            menu.Items.Add("Update Office (GitHub)", null, (s, e) => JalankanAksi("Update Office", Path.Combine(_repoRoot, "tools", "update-kantor.ps1"), ""));
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("Quit Launcher", null, (s, e) => { _keluarBenar = true; _tray.Visible = false; Close(); });

            _tray = new NotifyIcon
            {
                Icon = appIcon ?? SystemIcons.Application,
                Text = "Kantor Ricko — Unlayer Studio",
                ContextMenuStrip = menu,
                Visible = true
            };
            _tray.DoubleClick += (s, e) => TampilkanJendela();

            _timerStatus = new System.Windows.Forms.Timer { Interval = 3000 };
            _timerStatus.Tick += (s, e) => SegarkanStatusAsync();
            _timerStatus.Start();

            Shown += (s, e) =>
            {
                Native.SetDarkTitleBar(Handle);
                SegarkanStatusAsync();
                if (mulaiDiTray) Hide();
            };

            FormClosing += (s, e) =>
            {
                if (!_keluarBenar && e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    Hide();
                    if (!_sudahNotifTray)
                    {
                        _sudahNotifTray = true;
                        _tray.ShowBalloonTip(2500, "Kantor Ricko", "Launcher masih aktif di pojok kanan bawah. Klik kanan ikon untuk menu cepat.", ToolTipIcon.None);
                    }
                }
                else
                {
                    _timerStatus.Stop();
                    _tray.Visible = false;
                }
            };
        }

        public void TampilkanJendela()
        {
            if (InvokeRequired) { BeginInvoke(new Action(TampilkanJendela)); return; }
            Show();
            WindowState = FormWindowState.Normal;
            Native.ShowWindow(Handle, 9);
            Native.SetForegroundWindow(Handle);
            Activate();
        }

        private void BangunUI(Icon appIcon)
        {
            // --- Header ---
            var header = new Panel { Dock = DockStyle.Top, Height = 72, BackColor = Palet.Sisi };
            header.Paint += (s, e) =>
            {
                using (var pen = new Pen(Palet.Garis, 1f))
                    e.Graphics.DrawLine(pen, 0, header.Height - 1, header.Width, header.Height - 1);
            };

            var picLogo = new PictureBox
            {
                Location = new Point(20, 16),
                Size = new Size(40, 40),
                SizeMode = PictureBoxSizeMode.Zoom,
                BackColor = Color.Transparent
            };
            if (appIcon != null) picLogo.Image = new Icon(appIcon, 48, 48).ToBitmap();

            var lblJudul = new Label
            {
                Text = "Kantor Ricko",
                Location = new Point(70, 15),
                AutoSize = true,
                Font = new Font("Segoe UI Semibold", 13f),
                ForeColor = Palet.Teks,
                BackColor = Color.Transparent
            };
            var lblSub = new Label
            {
                Text = "Unlayer Studio Control",
                Location = new Point(71, 39),
                AutoSize = true,
                Font = new Font("Segoe UI", 8.5f),
                ForeColor = Palet.Teks3,
                BackColor = Color.Transparent
            };

            _lblStatusPill = new Label
            {
                Text = "Checking...",
                Location = new Point(292, 24),
                Size = new Size(112, 24),
                TextAlign = ContentAlignment.MiddleCenter,
                Font = new Font("Segoe UI Semibold", 8.5f),
                ForeColor = Palet.Teks2,
                BackColor = Palet.Muka
            };
            _lblStatusPill.Paint += (s, e) =>
            {
                using (var pen = new Pen(Palet.Garis2, 1f))
                    e.Graphics.DrawRectangle(pen, 0, 0, _lblStatusPill.Width - 1, _lblStatusPill.Height - 1);
            };

            header.Controls.AddRange(new Control[] { picLogo, lblJudul, lblSub, _lblStatusPill });
            Controls.Add(header);

            // --- Status 6 karyawan (grid 3x2) ---
            var lblTim = new Label
            {
                Text = "TEAM STATUS",
                Location = new Point(20, 86),
                AutoSize = true,
                Font = new Font("Segoe UI Semibold", 7.5f),
                ForeColor = Palet.Teks3
            };
            Controls.Add(lblTim);

            for (int i = 0; i < DAFTAR_TIM.Length; i++)
            {
                int col = i % 3;
                int row = i / 3;
                var kartu = new KartuKaryawan(DAFTAR_TIM[i][1])
                {
                    Location = new Point(20 + col * 130, 106 + row * 40),
                    Size = new Size(124, 34)
                };
                _kartu[DAFTAR_TIM[i][0]] = kartu;
                Controls.Add(kartu);
            }

            // --- Tombol Utama: Buka Kantor 3D ---
            _btnBuka3D = new TombolUnlayer
            {
                Text = "Open Kantor 3D (Browser)",
                Utama = true,
                Location = new Point(20, 196),
                Size = new Size(384, 42),
                Font = new Font("Segoe UI Semibold", 10f)
            };
            _btnBuka3D.Click += (s, e) => BukaBrowserKantor();
            Controls.Add(_btnBuka3D);

            // --- Grid 2x2 Aksi Utama ---
            _btnMulai = new TombolUnlayer
            {
                Text = "Start Office",
                SubTeks = "Resume last session",
                Location = new Point(20, 248),
                Size = new Size(187, 46)
            };
            _btnMulai.Click += (s, e) => JalankanAksi("Start Office", Path.Combine(_repoRoot, "mulai-kantor.ps1"), "");

            _btnTutup = new TombolUnlayer
            {
                Text = "Stop Office",
                SubTeks = "Close all employees",
                Bahaya = true,
                Location = new Point(217, 248),
                Size = new Size(187, 46)
            };
            _btnTutup.Click += (s, e) => JalankanAksi("Stop Office", Path.Combine(_repoRoot, "tutup-kantor.ps1"), "");

            _btnLihat = new TombolUnlayer
            {
                Text = "Show / Hide Terminal",
                SubTeks = "Toggle hidden tabs",
                Location = new Point(20, 302),
                Size = new Size(187, 46)
            };
            _btnLihat.Click += (s, e) => JalankanCepat(Path.Combine(_repoRoot, "tampilkan-kantor.ps1"), "");

            _btnUpdate = new TombolUnlayer
            {
                Text = "Update Office",
                SubTeks = "Pull latest from GitHub",
                Location = new Point(217, 302),
                Size = new Size(187, 46)
            };
            _btnUpdate.Click += (s, e) => JalankanAksi("Update Office", Path.Combine(_repoRoot, "tools", "update-kantor.ps1"), "");

            _btnBaru = new TombolUnlayer
            {
                Text = "Fresh Start (Reset Chats)",
                Location = new Point(20, 356),
                Size = new Size(384, 34),
                Font = new Font("Segoe UI", 8.8f)
            };
            _btnBaru.Click += (s, e) => KonfirmasiMejaBersih();

            Controls.AddRange(new Control[] { _btnMulai, _btnTutup, _btnLihat, _btnUpdate, _btnBaru });

            // --- Kotak Log Aktivitas ---
            var lblLog = new Label
            {
                Text = "ACTIVITY LOG",
                Location = new Point(20, 400),
                AutoSize = true,
                Font = new Font("Segoe UI Semibold", 7.5f),
                ForeColor = Palet.Teks3
            };
            Controls.Add(lblLog);

            var panelLog = new Panel
            {
                Location = new Point(20, 418),
                Size = new Size(384, 72),
                BackColor = Palet.Masuk,
                Padding = new Padding(6)
            };
            panelLog.Paint += (s, e) =>
            {
                using (var pen = new Pen(Palet.Garis, 1f))
                    e.Graphics.DrawRectangle(pen, 0, 0, panelLog.Width - 1, panelLog.Height - 1);
            };

            _txtLog = new TextBox
            {
                Dock = DockStyle.Fill,
                Multiline = true,
                ReadOnly = true,
                BorderStyle = BorderStyle.None,
                ScrollBars = ScrollBars.Vertical,
                BackColor = Palet.Masuk,
                ForeColor = Palet.Teks2,
                Font = new Font("Consolas", 8.2f),
                Text = "Ready. Click an action above."
            };
            panelLog.Controls.Add(_txtLog);
            Controls.Add(panelLog);

            _lblFooter = new Label
            {
                Text = "Close (X) minimizes to System Tray  |  Right-click tray icon to quit",
                Location = new Point(20, 496),
                AutoSize = true,
                Font = new Font("Segoe UI", 7.5f),
                ForeColor = Palet.Teks3
            };
            Controls.Add(_lblFooter);
        }

        private void KonfirmasiMejaBersih()
        {
            var r = MessageBox.Show(
                "Reset semua percakapan karyawan ke sesi baru?\n\nIngatan jangka panjang di Google Drive dan Task Control tetap aman.",
                "Fresh Start — Kantor Ricko",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question);
            if (r == DialogResult.Yes)
            {
                JalankanAksi("Fresh Start", Path.Combine(_repoRoot, "mulai-kantor.ps1"), "-Baru");
            }
        }

        private void BukaBrowserKantor()
        {
            string url = _urlKantorAktif;
            if (string.IsNullOrEmpty(url)) url = BacaUrlServer();
            if (!string.IsNullOrEmpty(url))
            {
                try
                {
                    Process.Start(new ProcessStartInfo(url) { UseShellExecute = true });
                    TambahLog("Opened Kantor 3D in browser.");
                }
                catch (Exception ex) { TambahLog("Failed to open browser: " + ex.Message); }
            }
            else
            {
                TambahLog("Kantor 3D is offline. Click 'Start Office' first.");
            }
        }

        private string BacaUrlServer()
        {
            try
            {
                string f = Path.Combine(_dirKantor, "server.json");
                if (!File.Exists(f)) return "";
                string txt = File.ReadAllText(f, Encoding.UTF8);
                var m = Regex.Match(txt, "\"url\"\\s*:\\s*\"([^\"]+)\"");
                return m.Success ? m.Groups[1].Value : "";
            }
            catch { return ""; }
        }

        private string BacaToken()
        {
            try
            {
                string f = Path.Combine(_dirKantor, "token.txt");
                return File.Exists(f) ? File.ReadAllText(f, Encoding.UTF8).Trim() : "";
            }
            catch { return ""; }
        }

        private void SegarkanStatusAsync()
        {
            ThreadPool.QueueUserWorkItem(_ =>
            {
                string url = BacaUrlServer();
                string token = BacaToken();
                var hasil = new Dictionary<string, string>();
                bool serverHidup = false;

                if (!string.IsNullOrEmpty(url) && !string.IsNullOrEmpty(token))
                {
                    try
                    {
                        var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:3737/api/state");
                        req.Headers["Authorization"] = "Bearer " + token;
                        req.Timeout = 1500;
                        using (var res = (HttpWebResponse)req.GetResponse())
                        using (var sr = new StreamReader(res.GetResponseStream(), Encoding.UTF8))
                        {
                            string json = sr.ReadToEnd();
                            serverHidup = true;
                            foreach (var t in DAFTAR_TIM)
                            {
                                string id = t[0];
                                var m = Regex.Match(json, "\"id\"\\s*:\\s*\"" + Regex.Escape(id) + "\"[^\\}]*?\"hadir\"\\s*:\\s*(true|false)[^\\}]*?\"status\"\\s*:\\s*\"([^\"]+)\"");
                                if (m.Success)
                                {
                                    bool hadir = m.Groups[1].Value == "true";
                                    hasil[id] = hadir ? m.Groups[2].Value : "off";
                                }
                            }
                        }
                    }
                    catch { serverHidup = false; }
                }

                if (IsDisposed) return;
                try
                {
                    BeginInvoke(new Action(() =>
                    {
                        _urlKantorAktif = serverHidup ? url : "";
                        int online = 0;
                        foreach (var t in DAFTAR_TIM)
                        {
                            string id = t[0];
                            string st = hasil.ContainsKey(id) ? hasil[id] : "off";
                            var k = _kartu[id];
                            if (st == "working") { k.WarnaTitik = Palet.Amber; k.StatusTeks = "working"; online++; }
                            else if (st == "approval") { k.WarnaTitik = Palet.Merah; k.StatusTeks = "needs ok"; online++; }
                            else if (st == "idle" || st == "waiting") { k.WarnaTitik = Palet.Hijau; k.StatusTeks = "online"; online++; }
                            else { k.WarnaTitik = Palet.Teks3; k.StatusTeks = "offline"; }
                            k.Invalidate();
                        }

                        if (!serverHidup)
                        {
                            _lblStatusPill.Text = "Offline";
                            _lblStatusPill.ForeColor = Palet.Teks3;
                            _tray.Text = "Kantor Ricko — Offline";
                        }
                        else if (online == DAFTAR_TIM.Length)
                        {
                            _lblStatusPill.Text = "Online  6/6";
                            _lblStatusPill.ForeColor = Palet.Hijau;
                            _tray.Text = "Kantor Ricko — Online (6/6)";
                        }
                        else
                        {
                            _lblStatusPill.Text = "Online  " + online + "/" + DAFTAR_TIM.Length;
                            _lblStatusPill.ForeColor = Palet.Amber;
                            _tray.Text = "Kantor Ricko — Online (" + online + "/" + DAFTAR_TIM.Length + ")";
                        }
                    }));
                }
                catch { }
            });
        }

        private void AturTombol(bool aktif)
        {
            _btnMulai.Enabled = aktif;
            _btnTutup.Enabled = aktif;
            _btnUpdate.Enabled = aktif;
            _btnBaru.Enabled = aktif;
        }

        private void TambahLog(string baris)
        {
            if (string.IsNullOrWhiteSpace(baris)) return;
            if (InvokeRequired) { BeginInvoke(new Action<string>(TambahLog), baris); return; }
            string jam = DateTime.Now.ToString("HH:mm:ss");
            if (_txtLog.Text == "Ready. Click an action above.") _txtLog.Text = "";
            _txtLog.AppendText("[" + jam + "] " + baris.TrimEnd() + Environment.NewLine);
            _txtLog.SelectionStart = _txtLog.Text.Length;
            _txtLog.ScrollToCaret();
        }

        private void JalankanCepat(string skrip, string argExtra)
        {
            if (!File.Exists(skrip)) { TambahLog("Script not found: " + skrip); return; }
            try
            {
                string ps = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), @"WindowsPowerShell\v1.0\powershell.exe");
                var psi = new ProcessStartInfo(ps, "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"" + skrip + "\" " + argExtra)
                {
                    WorkingDirectory = _repoRoot,
                    UseShellExecute = false,
                    CreateNoWindow = true
                };
                Process.Start(psi);
                TambahLog("Toggled terminal window.");
            }
            catch (Exception ex) { TambahLog("Error: " + ex.Message); }
        }

        private void JalankanAksi(string judul, string skrip, string argExtra)
        {
            if (_sibuk) { TambahLog("Wait for the current action to finish..."); return; }
            if (!File.Exists(skrip)) { TambahLog("Script not found: " + skrip); return; }

            _sibuk = true;
            AturTombol(false);
            _txtLog.Text = "";
            TambahLog("Running: " + judul + "...");

            ThreadPool.QueueUserWorkItem(_ =>
            {
                int exitCode = -1;
                try
                {
                    string ps = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.System), @"WindowsPowerShell\v1.0\powershell.exe");
                    var psi = new ProcessStartInfo(ps, "-NoProfile -ExecutionPolicy Bypass -File \"" + skrip + "\" " + argExtra)
                    {
                        WorkingDirectory = _repoRoot,
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        RedirectStandardOutput = true,
                        RedirectStandardError = true
                    };
                    using (var p = new Process { StartInfo = psi })
                    {
                        p.OutputDataReceived += (s, e) => { if (e.Data != null) TambahLog(e.Data); };
                        p.ErrorDataReceived += (s, e) => { if (e.Data != null) TambahLog("[!] " + e.Data); };
                        p.Start();
                        p.BeginOutputReadLine();
                        p.BeginErrorReadLine();
                        p.WaitForExit();
                        exitCode = p.ExitCode;
                    }
                }
                catch (Exception ex)
                {
                    TambahLog("Error: " + ex.Message);
                }

                if (IsDisposed) return;
                BeginInvoke(new Action(() =>
                {
                    _sibuk = false;
                    AturTombol(true);
                    TambahLog(exitCode == 0 ? judul + " done." : judul + " finished with code " + exitCode + ".");
                    SegarkanStatusAsync();
                }));
            });
        }
    }

    internal static class Program
    {
        private const string MUTEX_NAME = "Local\\KantorRickoLauncherSingleton";
        private const string EVENT_NAME = "Local\\KantorRickoLauncherShow";

        [STAThread]
        private static void Main(string[] args)
        {
            Native.SetProcessDPIAware();
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool createdNew;
            using (var mutex = new Mutex(true, MUTEX_NAME, out createdNew))
            {
                if (!createdNew)
                {
                    // Sudah berjalan di tray -> beri sinyal supaya jendelanya muncul ke depan.
                    try
                    {
                        using (var ev = EventWaitHandle.OpenExisting(EVENT_NAME)) ev.Set();
                    }
                    catch { }
                    return;
                }

                string repoRoot = TemukanRepoRoot();
                bool trayOnly = false;
                foreach (var a in args)
                    if (string.Equals(a, "--tray", StringComparison.OrdinalIgnoreCase)) trayOnly = true;

                var form = new FormUtama(repoRoot, trayOnly);

                // Thread kecil mendengarkan sinyal dari klik ulang ikon desktop
                using (var showEvent = new EventWaitHandle(false, EventResetMode.AutoReset, EVENT_NAME))
                {
                    var t = new Thread(() =>
                    {
                        while (!form.IsDisposed)
                        {
                            if (showEvent.WaitOne(500) && !form.IsDisposed)
                                form.TampilkanJendela();
                        }
                    }) { IsBackground = true };
                    t.Start();

                    Application.Run(form);
                }
            }
        }

        private static string TemukanRepoRoot()
        {
            string exeDir = Path.GetDirectoryName(Application.ExecutablePath) ?? "";
            string cfg = Path.Combine(exeDir, "repo-root.txt");
            if (File.Exists(cfg))
            {
                string p = File.ReadAllText(cfg, Encoding.UTF8).Trim();
                if (Directory.Exists(p)) return p;
            }
            string baku = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), @"Coding\Kantor-Ricko");
            if (Directory.Exists(baku)) return baku;
            return exeDir;
        }
    }
}
