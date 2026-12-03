/* TG 信息台 —— Telegram Mini App
   纯静态，无第三方依赖（只要 Telegram 官方的 web-app.js）。 */

(function () {
  "use strict";

  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  const inTG = !!(tg && tg.initData && tg.initData.length > 0);

  const DEMO_USER = {
    id: 10000000,
    first_name: "演示",
    last_name: "用户",
    username: "demo_user",
    language_code: "zh-hans",
    is_premium: true
  };

  const user = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) || (inTG ? null : DEMO_USER);

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  let toastTimer = null;
  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    requestAnimationFrame(() => t.classList.add("show"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove("show");
      setTimeout(() => t.classList.add("hidden"), 240);
    }, 2200);
  }

  function log(msg) {
    const box = $("actLog");
    const line = "› " + msg;
    box.textContent = box.textContent === "等待操作…" ? line : box.textContent + "\n" + line;
    box.scrollTop = box.scrollHeight;
  }

  /* ---------------- 初始化 ---------------- */

  if (tg) {
    try { tg.ready(); } catch (e) {}
    try { tg.expand(); } catch (e) {}
    try { tg.setHeaderColor("#0f1115"); } catch (e) {}
    try { tg.setBackgroundColor("#0f1115"); } catch (e) {}
    try {
      tg.onEvent("themeChanged", () => { renderTheme(); });
      tg.onEvent("viewportChanged", () => { renderEnv(); });
    } catch (e) {}
  }

  if (!inTG) {
    $("demoHint").classList.remove("hidden");
  }

  renderUser();
  renderEnv();
  renderInit();
  renderTheme();
  renderCaps();
  bindTabs();
  bindActions();
  bindNotes();
  bindPlay();
  renderFooter();

  /* ---------------- 身份 ---------------- */

  function renderUser() {
    if (!user) {
      $("userName").textContent = "未获取到用户";
      $("userHandle").textContent = "请从 Bot 的菜单按钮进入";
      $("userMeta").textContent = inTG ? "initDataUnsafe.user 为空" : "";
      $("avatar").textContent = "?";
      return;
    }
    const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || "无名";
    $("userName").textContent = name;
    $("userHandle").textContent = user.username ? "@" + user.username : "无用户名";
    $("avatar").textContent = name.slice(0, 1);
    $("premiumBadge").classList.toggle("hidden", !user.is_premium);

    const bits = [
      "ID " + user.id,
      user.language_code ? "语言 " + user.language_code : "",
      user.allows_write_to_pm ? "允许私信" : ""
    ].filter(Boolean);
    $("userMeta").textContent = bits.join(" · ");

    if (user.photo_url) {
      const img = new Image();
      img.onload = () => {
        $("avatar").textContent = "";
        img.style.width = "100%";
        img.style.height = "100%";
        img.style.objectFit = "cover";
        $("avatar").appendChild(img);
      };
      img.src = user.photo_url;
    }
  }

  /* ---------------- 运行环境 ---------------- */

  function renderEnv() {
    if (!tg) {
      $("sPlatform").textContent = "浏览器";
      $("sVersion").textContent = "—";
      $("sScheme").textContent = "light";
      $("sViewport").textContent = window.innerHeight + "px";
    } else {
      $("sPlatform").textContent = tg.platform || "—";
      $("sVersion").textContent = tg.version || "—";
      $("sScheme").textContent = tg.colorScheme || "—";
      $("sViewport").textContent = (tg.viewportHeight || window.innerHeight) + "px";
    }

    const rows = [];
    const push = (k, v) => { if (v !== undefined && v !== null && v !== "") rows.push([k, String(v)]); };

    push("Telegram 客户端平台", tg && tg.platform);
    push("WebApp 版本", tg && tg.version);
    push("配色模式", tg && tg.colorScheme);
    push("是否已展开", tg ? (tg.isExpanded ? "是" : "否") : "—");
    push("视口高度", tg && tg.viewportHeight);
    push("稳定视口高度", tg && tg.viewportStableHeight);
    push("顶部安全区", tg && tg.safeAreaInset && tg.safeAreaInset.top);
    push("底部安全区", tg && tg.safeAreaInset && tg.safeAreaInset.bottom);
    push("内容安全区顶部", tg && tg.contentSafeAreaInset && tg.contentSafeAreaInset.top);
    push("浏览器 User-Agent", navigator.userAgent);
    push("界面语言", navigator.language);
    push("屏幕尺寸", screen.width + " × " + screen.height);
    push("像素比 DPR", window.devicePixelRatio);
    push("时区", Intl.DateTimeFormat().resolvedOptions().timeZone);
    push("设备内存", navigator.deviceMemory ? navigator.deviceMemory + " GB" : "未暴露");
    push("CPU 线程", navigator.hardwareConcurrency || "未暴露");
    push("网络类型", navigator.connection ? navigator.connection.effectiveType : "未暴露");
    push("页面地址", location.href);

    const t = $("envTable");
    t.innerHTML = "";
    for (const [k, v] of rows) {
      const tr = document.createElement("tr");
      const td1 = el("td", "k", k);
      const td2 = el("td", "v", v);
      tr.appendChild(td1);
      tr.appendChild(td2);
      t.appendChild(tr);
    }
  }

  /* ---------------- initData ---------------- */

  function renderInit() {
    const raw = tg ? tg.initData || "" : "";
    const unsafe = (tg && tg.initDataUnsafe) || {};

    $("rawInit").textContent = raw || "（空：不是从 Telegram 内打开，或 Bot 没有配置 Mini App 菜单）";
    $("rawUnsafe").textContent = JSON.stringify(unsafe, null, 2);

    const rows = [];
    const add = (k, v) => rows.push([k, v]);

    add("initData 长度", raw.length + " 字符");

    if (raw) {
      const p = new URLSearchParams(raw);
      const known = ["query_id", "user", "receiver", "chat_type", "chat_instance", "start_param", "auth_date", "hash"];
      for (const key of known) {
        if (!p.has(key)) continue;
        let val = p.get(key) || "";
        if (key === "auth_date") {
          const ts = parseInt(val, 10);
          if (!isNaN(ts)) val = val + "（" + new Date(ts * 1000).toLocaleString() + "）";
        }
        if (key === "hash") val = val.slice(0, 16) + "…（" + val.length + " 位）";
        if (key === "user") {
          try {
            const u = JSON.parse(p.get("user"));
            val = [u.first_name, u.last_name].filter(Boolean).join(" ") + " / @" + (u.username || "—") + " / " + u.id;
          } catch (e) {}
        }
        add(key, val);
      }
      for (const [k, v] of p.entries()) {
        if (!known.includes(k)) add(k, v.length > 60 ? v.slice(0, 60) + "…" : v);
      }
    } else {
      add("状态", "无 initData（未在 Telegram 内打开）");
    }

    if (unsafe.start_param) add("start_param（深链参数）", unsafe.start_param);
    if (unsafe.chat_type) add("chat_type", unsafe.chat_type);
    if (unsafe.chat_instance) add("chat_instance", unsafe.chat_instance);
    if (unsafe.can_send_gift) add("can_send_gift", unsafe.can_send_gift);

    const t = $("initTable");
    t.innerHTML = "";
    for (const [k, v] of rows) {
      const tr = document.createElement("tr");
      tr.appendChild(el("td", "k", k));
      tr.appendChild(el("td", "v", v));
      t.appendChild(tr);
    }

    $("copyInit").onclick = () => {
      const text = raw || JSON.stringify(unsafe, null, 2);
      copyText(text, "initData 已复制");
    };
  }

  /* ---------------- 主题 ---------------- */

  function renderTheme() {
    const tp = (tg && tg.themeParams) || {};
    const list = [
      ["bg_color", tp.bg_color || "#0f1115"],
      ["secondary_bg_color", tp.secondary_bg_color || "#171a21"],
      ["text_color", tp.text_color || "#eceff4"],
      ["hint_color", tp.hint_color || "#8b93a1"],
      ["link_color", tp.link_color || "#4c9aff"],
      ["button_color", tp.button_color || "#4c9aff"],
      ["button_text_color", tp.button_text_color || "#ffffff"],
      ["header_bg_color", tp.header_bg_color || "#0f1115"],
      ["accent_text_color", tp.accent_text_color || "#4c9aff"],
      ["section_bg_color", tp.section_bg_color || "#171a21"],
      ["section_header_text_color", tp.section_header_text_color || "#8b93a1"],
      ["subtitle_text_color", tp.subtitle_text_color || "#8b93a1"],
      ["destructive_text_color", tp.destructive_text_color || "#ff5d5d"]
    ];

    const sw = $("swatches");
    sw.innerHTML = "";
    const t = $("themeTable");
    t.innerHTML = "";

    for (const [k, v] of list) {
      const box = el("div", "sw");
      box.style.background = v;
      box.textContent = "";
      box.title = k + " " + v;
      const label = el("div", "", v);
      label.style.fontSize = "9px";
      label.style.color = "rgba(255,255,255,.55)";
      label.style.marginTop = "-14px";
      sw.appendChild(box);

      const tr = document.createElement("tr");
      tr.appendChild(el("td", "k", k));
      tr.appendChild(el("td", "v", v));
      t.appendChild(tr);
    }

    const scheme = (tg && tg.colorScheme) || "light";
    document.body.classList.toggle("light", scheme === "light" && !inTG ? true : scheme === "light");
  }

  /* ---------------- 能力 ---------------- */

  function hasFn(obj, name) {
    return !!(obj && typeof obj[name] === "function");
  }

  function renderCaps() {
    const caps = [
      ["触感反馈", "HapticFeedback", hasFn(tg && tg.HapticFeedback, "impactOccurred")],
      ["云存储", "CloudStorage", hasFn(tg && tg.CloudStorage, "getItem")],
      ["二维码扫描", "showScanQrPopup", hasFn(tg, "showScanQrPopup")],
      ["定位", "LocationManager", hasFn(tg && tg.LocationManager, "getLocation")],
      ["生物识别", "BiometricManager", !!(tg && tg.BiometricManager)],
      ["剪贴板读取", "clipboard", hasFn(navigator.clipboard, "readText")],
      ["剪贴板写入", "clipboard", hasFn(navigator.clipboard, "writeText")],
      ["系统通知", "__", hasFn(window, "Notification")],
      ["内联查询", "switchInlineQuery", hasFn(tg, "switchInlineQuery")],
      ["分享链接", "shareURL", hasFn(tg, "shareURL")],
      ["发送数据", "sendData", hasFn(tg, "sendData")],
      ["主按钮", "MainButton", !!(tg && tg.MainButton)],
      ["返回按钮", "BackButton", !!(tg && tg.BackButton)],
      ["设置按钮", "SettingsButton", !!(tg && tg.SettingsButton)],
      ["底部弹窗", "showPopup", hasFn(tg, "showPopup")],
      ["系统提示框", "showAlert", hasFn(tg, "showAlert")],
      ["文件下载", "downloadFile", hasFn(tg, "downloadFile")],
      ["震动 API", "vibrate", hasFn(navigator, "vibrate")]
    ];

    const box = $("capList");
    box.innerHTML = "";
    let ok = 0;
    for (const [name, api, on] of caps) {
      if (on) ok++;
      const row = el("div", "cap" + (on ? " on" : " off"));
      row.appendChild(el("i", "", on ? "✓" : "–"));
      row.appendChild(el("span", "", name));
      row.appendChild(el("span", "desc", api));
      box.appendChild(row);
    }
    $("capScore").textContent = ok + " / " + caps.length + " 可用";
  }

  /* ---------------- 交互 ---------------- */

  function bindTabs() {
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        document.querySelectorAll(".tabPane").forEach((p) => {
          p.classList.toggle("hidden", p.dataset.pane !== btn.dataset.tab);
        });
      });
    });

    $("themeBtn").addEventListener("click", () => {
      document.body.classList.toggle("light");
      toast(document.body.classList.contains("light") ? "切到浅色" : "切到深色");
    });
  }

  function haptic(style) {
    if (!tg || !tg.HapticFeedback) {
      if (navigator.vibrate) navigator.vibrate(30);
      return false;
    }
    try {
      if (style === "success" || style === "error" || style === "warning") {
        tg.HapticFeedback.notificationOccurred(style);
      } else {
        tg.HapticFeedback.impactOccurred(style || "medium");
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(() => toast(okMsg || "已复制"))
        .catch(() => fallbackCopy(text, okMsg));
      return;
    }
    fallbackCopy(text, okMsg);
  }

  function fallbackCopy(text, okMsg) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast(okMsg || "已复制");
    } catch (e) {
      toast("复制失败，手动长按选择");
    }
  }

  function bindActions() {
    document.querySelectorAll("[data-act]").forEach((btn) => {
      btn.addEventListener("click", () => doAction(btn.dataset.act));
    });
  }

  function doAction(act) {
    switch (act) {
      case "haptic": {
        const ok = haptic("heavy");
        log(ok ? "触感反馈：heavy 已触发" : "这个客户端不支持触感 API");
        toast(ok ? "震了一下" : "不支持触感");
        break;
      }
      case "alert": {
        if (tg && tg.showAlert) tg.showAlert("这是 Telegram 原生弹窗，不是浏览器的 alert。");
        else window.alert("普通浏览器弹窗（不在 TG 内）");
        log("弹出 showAlert");
        break;
      }
      case "confirm": {
        if (tg && tg.showConfirm) {
          tg.showConfirm("点确认会给你一个成功触感，点取消给错误触感。", (ok) => {
            haptic(ok ? "success" : "error");
            log(ok ? "确认：success 触感" : "取消：error 触感");
          });
        } else {
          const ok = window.confirm("普通浏览器确认框");
          log(ok ? "确认" : "取消");
        }
        break;
      }
      case "popup": {
        if (tg && tg.showPopup) {
          tg.showPopup({
            title: "自定义弹窗",
            message: "可以带按钮、可以带回调。",
            buttons: [
              { id: "a", type: "default", text: "知道啦" },
              { id: "b", type: "destructive", text: "删掉" }
            ]
          }, (id) => log("popup 点了：" + id));
        } else {
          toast("当前环境不支持 showPopup");
        }
        break;
      }
      case "clip": {
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText()
            .then((t) => {
              log("剪贴板内容：" + (t ? t.slice(0, 80) : "（空）"));
              toast(t ? "读到 " + t.length + " 个字符" : "剪贴板是空的");
            })
            .catch(() => toast("浏览器拒绝了读取剪贴板"));
        } else {
          toast("不支持读剪贴板");
        }
        break;
      }
      case "clipwrite": {
        copyText("来自 TG 信息台：" + new Date().toLocaleString(), "已写进剪贴板");
        log("写入剪贴板");
        break;
      }
      case "locate": {
        log("请求定位…");
        if (tg && tg.LocationManager && tg.LocationManager.init) {
          tg.LocationManager.init(() => {
            tg.LocationManager.getLocation((data) => {
              if (data) {
                log("纬度 " + data.latitude + "，经度 " + data.longitude + "，精度 " + data.accuracy + " 米");
                toast("定位成功");
              } else {
                log("定位失败：可能没在 BotFather 里给 Bot 开定位权限");
                toast("拿不到定位");
              }
            });
          });
        } else if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (p) => {
              log("纬度 " + p.coords.latitude.toFixed(5) + "，经度 " + p.coords.longitude.toFixed(5));
              toast("定位成功");
            },
            (e) => {
              log("定位失败：" + e.message);
              toast("定位失败");
            },
            { timeout: 12000 }
          );
        } else {
          toast("不支持定位");
        }
        break;
      }
      case "qr": {
        if (tg && tg.showScanQrPopup) {
          tg.showScanQrPopup({ text: "对准二维码" }, (text) => {
            log("扫到：" + text);
            toast("扫到 " + text.slice(0, 24));
            return true;
          });
        } else {
          toast("这个客户端不支持扫码");
        }
        break;
      }
      case "mainbtn": {
        if (tg && tg.MainButton) {
          tg.MainButton.setText("点我一下");
          tg.MainButton.show();
          tg.MainButton.onClick(() => {
            haptic("success");
            toast("主按钮被点了");
            tg.MainButton.hide();
            log("MainButton 点击");
          });
          log("底部主按钮已显示");
        } else {
          toast("不支持 MainButton");
        }
        break;
      }
      case "share": {
        const url = location.href;
        if (tg && tg.shareURL) {
          tg.shareURL(url, "这个 TG 信息台挺好玩的");
          log("调起 shareURL");
        } else if (tg && tg.openTelegramLink) {
          tg.openTelegramLink("https://t.me/share/url?url=" + encodeURIComponent(url));
          log("调起 tg 分享链接");
        } else {
          copyText(url, "已复制链接，粘到聊天里");
        }
        break;
      }
      case "inline": {
        if (tg && tg.switchInlineQuery) {
          tg.switchInlineQuery("hello", ["users", "groups", "channels"]);
          log("切到内联查询");
        } else {
          toast("不支持内联查询");
        }
        break;
      }
      case "link": {
        if (tg && tg.openLink) {
          tg.openLink("https://t.me/telegram");
          log("openLink 打开 t.me");
        } else {
          window.open("https://t.me/telegram", "_blank");
        }
        break;
      }
      default:
        break;
    }
  }

  /* ---------------- 云便签 ---------------- */

  const NOTE_PREFIX = "note_";

  function bindNotes() {
    $("noteSave").addEventListener("click", () => {
      const text = $("noteInput").value.trim();
      if (!text) {
        toast("先写点什么");
        return;
      }
      const key = NOTE_PREFIX + Date.now();
      if (tg && tg.CloudStorage) {
        tg.CloudStorage.setItem(key, text, (err, ok) => {
          if (err) {
            log("云存储写入失败：" + err);
            toast("写云端失败");
          } else {
            log("已写入 CloudStorage：" + key);
            toast("已存到 Telegram 云端");
            $("noteInput").value = "";
            loadNotes();
          }
        });
      } else {
        localStorage.setItem(key, text);
        log("无 CloudStorage，退回 localStorage");
        toast("这个环境没有云存储，先存在本机");
        $("noteInput").value = "";
        loadNotes();
      }
    });

    $("noteLoad").addEventListener("click", () => {
      loadNotes();
      toast("刷新列表");
    });

    $("noteClear").addEventListener("click", () => {
      if (!tg || !tg.CloudStorage) {
        Object.keys(localStorage)
          .filter((k) => k.startsWith(NOTE_PREFIX))
          .forEach((k) => localStorage.removeItem(k));
        loadNotes();
        toast("已清空本机便签");
        return;
      }
      tg.CloudStorage.getKeys((err, keys) => {
        const mine = (keys || []).filter((k) => k.startsWith(NOTE_PREFIX));
        if (!mine.length) {
          toast("没有便签可清");
          return;
        }
        let left = mine.length;
        mine.forEach((k) => {
          tg.CloudStorage.removeItem(k, () => {
            if (--left === 0) {
              loadNotes();
              toast("云端便签已清空");
            }
          });
        });
      });
    });

    loadNotes();
  }

  function loadNotes() {
    const box = $("noteList");
    box.innerHTML = "";

    const render = (items) => {
      if (!items.length) {
        box.appendChild(el("div", "note", "还没有便签。"));
        return;
      }
      items.sort((a, b) => b.key.localeCompare(a.key));
      for (const it of items) {
        const row = el("div", "note");
        const txt = el("span", "txt", it.value);
        const time = el("span", "time", new Date(parseInt(it.key.replace(NOTE_PREFIX, ""), 10)).toLocaleString());
        const del = el("button", "del", "删");
        row.appendChild(txt);
        row.appendChild(time);
        row.appendChild(del);

        del.addEventListener("click", () => {
          if (tg && tg.CloudStorage) {
            tg.CloudStorage.removeItem(it.key, () => {
              log("已删除 " + it.key);
              loadNotes();
            });
          } else {
            localStorage.removeItem(it.key);
            loadNotes();
          }
        });
        box.appendChild(row);
      }
    };

    if (tg && tg.CloudStorage) {
      tg.CloudStorage.getKeys((err, keys) => {
        const mine = (keys || []).filter((k) => k.startsWith(NOTE_PREFIX));
        if (!mine.length) {
          render([]);
          return;
        }
        const out = [];
        let left = mine.length;
        mine.forEach((k) => {
          tg.CloudStorage.getItems([k], (e, vals) => {
            if (!e && vals && vals[k] !== undefined) out.push({ key: k, value: vals[k] });
            if (--left === 0) render(out);
          });
        });
      });
    } else {
      const items = Object.keys(localStorage)
        .filter((k) => k.startsWith(NOTE_PREFIX))
        .map((k) => ({ key: k, value: localStorage.getItem(k) }));
      render(items);
    }
  }

  /* ---------------- 小玩法 ---------------- */

  const SLIPS = [
    "今日宜：把手机倒过来看这条消息",
    "今日忌：在群里发长语音",
    "今日签：一切都在慢慢变好",
    "宜整理桌面，忌点外卖三连",
    "签：你等的那件事，正在路上",
    "今日宜早睡，签文说：明天会用得上精神",
    "宜喝一杯水，忌再喝第四杯咖啡",
    "签：少说话，多做事，运气会自己找上门",
    "今日宜把待办砍掉一半",
    "签：机会藏在你不愿意开始的那件事里"
  ];

  let focusTimer = null;
  let focusLeft = 0;

  function bindPlay() {
    $("drawBtn").addEventListener("click", () => {
      const slip = $("slip");
      slip.classList.remove("pop");
      void slip.offsetWidth;
      const idx = Math.floor(Math.random() * SLIPS.length);
      slip.textContent = SLIPS[idx];
      slip.classList.add("pop");
      haptic("medium");
      log("抽签：" + SLIPS[idx]);
    });

    document.querySelectorAll("[data-min]").forEach((btn) => {
      btn.addEventListener("click", () => startFocus(parseInt(btn.dataset.min, 10)));
    });

    $("focusStop").addEventListener("click", () => {
      stopFocus();
      toast("计时停下来了");
    });

    $("cardBtn").addEventListener("click", () => {
      drawNameCard();
      $("nameCard").classList.remove("hidden");
      $("cardDownload").classList.remove("hidden");
      toast("名片生成好了");
      haptic("light");
    });
  }

  function startFocus(minutes) {
    stopFocus();
    focusLeft = minutes * 60;
    tickFocus();
    focusTimer = setInterval(tickFocus, 1000);
    log("开始专注 " + minutes + " 分钟");
  }

  function stopFocus() {
    if (focusTimer) clearInterval(focusTimer);
    focusTimer = null;
  }

  function tickFocus() {
    const m = Math.floor(focusLeft / 60);
    const s = focusLeft % 60;
    $("timer").textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    if (focusLeft <= 0) {
      stopFocus();
      haptic("success");
      toast("时间到，起来活动一下");
      log("专注结束");
      return;
    }
    focusLeft--;
  }

  function drawNameCard() {
    const cv = $("nameCard");
    const ctx = cv.getContext("2d");
    const W = cv.width;
    const H = cv.height;

    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#182033");
    g.addColorStop(0.55, "#141a26");
    g.addColorStop(1, "#241a33");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 光斑
    const rg = ctx.createRadialGradient(W * 0.18, H * 0.1, 30, W * 0.18, H * 0.1, W * 0.6);
    rg.addColorStop(0, "rgba(76,154,255,.35)");
    rg.addColorStop(1, "rgba(76,154,255,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    const name = user ? [user.first_name, user.last_name].filter(Boolean).join(" ") : "匿名用户";
    const handle = user && user.username ? "@" + user.username : "无用户名";
    const uid = user ? user.id : "—";

    // 头像圆
    ctx.beginPath();
    ctx.arc(96, 96, 46, 0, Math.PI * 2);
    const ag = ctx.createLinearGradient(50, 50, 142, 142);
    ag.addColorStop(0, "#4c9aff");
    ag.addColorStop(1, "#7b61ff");
    ctx.fillStyle = ag;
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 40px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name.slice(0, 1), 96, 100);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#eef2f8";
    ctx.font = "bold 32px system-ui, sans-serif";
    ctx.fillText(name, 166, 88);

    ctx.fillStyle = "#8f9ab0";
    ctx.font = "20px system-ui, sans-serif";
    ctx.fillText(handle, 166, 122);
    ctx.fillText("ID " + uid, 166, 150);

    // 分隔
    ctx.strokeStyle = "rgba(255,255,255,.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(48, 196);
    ctx.lineTo(W - 48, 196);
    ctx.stroke();

    ctx.fillStyle = "#c8d2e4";
    ctx.font = "22px system-ui, sans-serif";
    ctx.fillText("Telegram Mini App · 信息台", 48, 244);

    ctx.fillStyle = "#7c8698";
    ctx.font = "18px system-ui, sans-serif";
    ctx.fillText(location.href.replace(/^https?:\/\//, ""), 48, 282);

    ctx.fillStyle = "#4c9aff";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.fillText((tg ? tg.platform : "web") + " · WebApp " + (tg ? tg.version : "—"), 48, 316);

    $("cardDownload").href = cv.toDataURL("image/png");
  }

  /* ---------------- 页脚 ---------------- */

  function renderFooter() {
    const now = new Date();
    const ver = tg ? tg.version : "外部浏览器";
    $("footerNote").textContent = "Mini App v1.0 · " + ver + " · " + now.getFullYear();
  }
})();
