// myProfile.js — handles image upload, persistence, uppercase enforcement and password rules
(() => {
  const LS_IMAGE_KEY = "profileImageDataURL_v2";
  const FORM_KEY = "profile_v1";

  const img = document.getElementById("profileImage");
  const avatarInput = document.getElementById("avatarInput");
  const removeBtn = document.getElementById("removeBtn");
  const form = document.getElementById("profileForm");
  const clearBtn = document.getElementById("clearBtn");
  const passwordInput = document.getElementById("password");

  // Fields to enforce uppercase for (string inputs)
  const UPPERCASE_FIELDS = [
    "firstName",
    "lastName",
    "email",
    "phone",
    "almaMater",
    "interest",
  ];

  // Password rules
  const PASSWORD_MIN = 10;
  const PASSWORD_MAX = 20;
  const passwordHelpId = "passwordHelpMsg";

  // helpers
  const setDefaultAvatar = () => {
    img.src =
      "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240' viewBox='0 0 240 240'><rect width='100%25' height='100%25' fill='%23e6e9ee'/><g fill='%239ca3af'><circle cx='120' cy='80' r='44'/><path d='M40 200c10-34 46-58 80-58s70 24 80 58H40z'/></g></svg>";
  };

  const createPasswordHelp = () => {
    let el = document.getElementById(passwordHelpId);
    if (!el) {
      el = document.createElement("div");
      el.id = passwordHelpId;
      el.style.fontSize = "0.85rem";
      el.style.color = "#6b7280";
      el.style.marginTop = "6px";
      passwordInput.insertAdjacentElement("afterend", el);
    }
    return el;
  };

  const validatePassword = (pwd) => {
    if (!pwd) return { ok: false, message: "Password is required." };
    if (pwd.length < PASSWORD_MIN || pwd.length > PASSWORD_MAX) {
      return {
        ok: false,
        message: `Password must be ${PASSWORD_MIN}-${PASSWORD_MAX} characters.`,
      };
    }
    if (!/[A-Z]/.test(pwd))
      return {
        ok: false,
        message: "Password must contain at least one uppercase letter.",
      };
    if (!/[a-z]/.test(pwd))
      return {
        ok: false,
        message: "Password must contain at least one lowercase letter.",
      };
    if (!/[^A-Za-z0-9]/.test(pwd))
      return {
        ok: false,
        message: "Password must contain at least one special character.",
      };
    return { ok: true, message: "Password looks good." };
  };

  const saveFormData = async () => {
    try {
      // collect and uppercase where needed
      const data = {
        firstName: (form.firstName.value || "").toUpperCase(),
        lastName: (form.lastName.value || "").toUpperCase(),
        dob: form.dob.value || "",
        phone: (form.phone.value || "").toUpperCase(),
        email: (form.email.value || "").toUpperCase(),
        almaMater: (form.almaMater.value || "").toUpperCase(),
        maritalStatus: form.querySelector('input[name="maritalStatus"]:checked')
          ? form
              .querySelector('input[name="maritalStatus"]:checked')
              .value.toUpperCase()
          : "",
        interest: (form.interest.value || "").toUpperCase(),
      };

      // password: only store hash if meets criteria
      const pwd = form.password.value || "";
      const res = validatePassword(pwd);
      if (pwd && res.ok) {
        // hash password (note: not secure for production, demo only)
        const enc = new TextEncoder().encode(pwd);
        const hashBuffer = await crypto.subtle.digest("SHA-256", enc);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray
          .map((b) => b.toString(16).padStart(2, "0"))
          .join("");
        data.passwordHash = hashHex;
      } else {
        // remove any previous stored hash if password invalid or empty
        data.passwordHash = "";
      }

      localStorage.setItem(FORM_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn("Could not save form data", e);
    }
  };

  const loadFormData = () => {
    try {
      const raw = localStorage.getItem(FORM_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);

      for (const key of [
        "firstName",
        "lastName",
        "dob",
        "phone",
        "email",
        "almaMater",
        "maritalStatus",
        "interest",
      ]) {
        if (data[key] !== undefined && data[key] !== null) {
          const el =
            document.getElementById(key) ||
            document.querySelector(`[name="${key}"]`);
          if (el) {
            if (el.type === "radio") {
              const radio = document.querySelector(
                `input[name="${key}"][value="${data[key]}"]`
              );
              if (radio) radio.checked = true;
            } else if (el.tagName === "SELECT") {
              el.value = data[key];
            } else if (el.tagName === "INPUT") {
              // preserve DOB format
              if (el.type === "date") el.value = data[key];
              else el.value = data[key];
            }
          }
        }
      }

      // ensure displayed uppercase for text fields
      for (const name of UPPERCASE_FIELDS) {
        const el = document.getElementById(name);
        if (el && el.value) el.value = el.value.toUpperCase();
      }
    } catch (e) {
      console.warn("Could not load form data", e);
    }
  };

  // Load persisted image
  document.addEventListener("DOMContentLoaded", () => {
    try {
      const image = localStorage.getItem(LS_IMAGE_KEY);
      if (image) img.src = image;
    } catch (e) {
      console.warn("Could not load image", e);
    }

    loadFormData();

    // set up password help UI
    const pHelp = createPasswordHelp();
    pHelp.textContent = "";
  });

  // Avatar upload
  avatarInput.addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return alert("Please select an image file.");
    const reader = new FileReader();
    reader.onload = () => {
      img.src = reader.result;
      try {
        localStorage.setItem(LS_IMAGE_KEY, reader.result);
      } catch (err) {
        console.warn("Could not save image", err);
      }
    };
    reader.readAsDataURL(file);
  });

  removeBtn.addEventListener("click", () => {
    setDefaultAvatar();
    avatarInput.value = "";
    try {
      localStorage.removeItem(LS_IMAGE_KEY);
    } catch (e) {
      console.warn(e);
    }
  });

  // Uppercase enforcement: transform on input for specified fields
  for (const name of UPPERCASE_FIELDS) {
    const el = document.getElementById(name);
    if (!el) continue;
    el.addEventListener("input", (e) => {
      // preserve cursor position if possible
      const start = el.selectionStart;
      const end = el.selectionEnd;
      el.value = el.value.toUpperCase();
      try {
        el.setSelectionRange(start, end);
      } catch (e) {}
    });
  }

  // Password live validation
  passwordInput.addEventListener("input", () => {
    const msg = validatePassword(passwordInput.value);
    const help = createPasswordHelp();
    if (!passwordInput.value) {
      passwordInput.setCustomValidity("");
      help.textContent = "";
      return;
    }
    if (!msg.ok) {
      passwordInput.setCustomValidity(msg.message);
      help.textContent = msg.message;
      help.style.color = "#ef4444";
      passwordInput.classList.add("invalid");
    } else {
      passwordInput.setCustomValidity("");
      help.textContent = msg.message;
      help.style.color = "#16a34a";
      passwordInput.classList.remove("invalid");
    }
  });

  // Form: validation + submit
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Apply uppercase to fields before validation/save
    for (const name of UPPERCASE_FIELDS) {
      const el = document.getElementById(name);
      if (el && el.value) el.value = el.value.toUpperCase();
    }

    // Use browser validation first
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Ensure marital status selected
    const marital = form.querySelector('input[name="maritalStatus"]:checked');
    if (!marital) {
      alert("Please select your marital status.");
      return;
    }

    // Ensure terms checkbox
    if (!form.agree.checked) {
      alert("You must agree to the terms and conditions to create an account.");
      return;
    }

    // Validate password: required at creation
    const pwd = passwordInput.value || "";
    const pwdRes = validatePassword(pwd);
    if (!pwdRes.ok) {
      passwordInput.setCustomValidity(pwdRes.message);
      form.reportValidity();
      return;
    }

    // All good — persist (password hashed inside saveFormData)
    await saveFormData();

    // Optionally mark account as created
    localStorage.setItem("profile_account_created", "1");

    // Redirect user to external link (Harvard) after successful creation
    window.location.href = 'https://www.harvard.edu/';
  });

  // Persist on input changes
  form.addEventListener("input", () => {
    // Debounce not necessary for small forms
    saveFormData();
  });

  // Clear form and storage
  clearBtn.addEventListener("click", () => {
    if (!confirm("Clear form and remove saved profile data?")) return;
    form.reset();
    setDefaultAvatar();
    try {
      localStorage.removeItem(FORM_KEY);
      localStorage.removeItem(LS_IMAGE_KEY);
      localStorage.removeItem("profile_account_created");
    } catch (e) {
      console.warn(e);
    }
    const help = document.getElementById(passwordHelpId);
    if (help) help.textContent = "";
  });

  // Make label keyboard accessible
  const uploadLabel = document.querySelector('label[for="avatarInput"]');
  if (uploadLabel) {
    uploadLabel.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        avatarInput.click();
      }
    });
  }
})();
