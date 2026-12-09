/**
 * Aurora Auth UX Controller (Login, Registration, Forgot Password, Keystroke Pulses & Audio)
 */
(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("aurora-canvas");
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const aurora = window.AuroraScene
      ? window.AuroraScene.init(canvas)
      : {
          isFallback: true,
          setFocusState() {},
          setLoadingState() {},
          triggerKeystrokePulse() {},
          triggerErrorGlow() {},
          triggerSuccess() {},
          toggleAudio() {
            return false;
          },
        };

    if (aurora.isFallback) {
      document.body.classList.add("webgl-fallback");
    }

    const card = document.querySelector(".login-card");
    const cardAura = document.querySelector(".card-light-aura");
    const audioBtn = document.getElementById("audio-toggle-btn");

    // -------------------------------------------------------------------------
    // Light-Streak Particle Convergence Burst (Materializes Card)
    // -------------------------------------------------------------------------
    function runCardStreakBurst() {
      const pCanvas = document.getElementById("card-particles-canvas");
      if (!pCanvas || prefersReducedMotion) return;
      const ctx = pCanvas.getContext("2d");
      if (!ctx) return;

      const rect = pCanvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      pCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
      pCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.scale(dpr, dpr);

      const cx = rect.width * 0.5;
      const cy = rect.height * 0.5;
      const colors = ["#34d399", "#2dd4bf", "#38bdf8", "#a78bfa"];
      const streaks = Array.from({ length: 120 }, () => {
        const angle = Math.random() * Math.PI * 2;
        const dist = 120 + Math.random() * 240;
        const tx = cx + (Math.random() - 0.5) * 340;
        const ty = cy + (Math.random() - 0.5) * 420;
        return {
          sx: cx + Math.cos(angle) * dist,
          sy: cy + Math.sin(angle) * dist,
          tx,
          ty,
          color: colors[Math.floor(Math.random() * colors.length)],
          delay: Math.random() * 0.25,
          duration: 0.65 + Math.random() * 0.45,
        };
      });

      const start = performance.now();
      function drawFrame(now) {
        const elapsed = (now - start) / 1000;
        ctx.clearRect(0, 0, rect.width, rect.height);
        let active = false;

        streaks.forEach((s) => {
          const t = (elapsed - s.delay) / s.duration;
          if (t < 0) {
            active = true;
            return;
          }
          if (t >= 1) return;
          active = true;

          const ease = 1 - Math.pow(1 - t, 3);
          const tailEase = Math.max(0, 1 - Math.pow(1 - Math.max(0, t - 0.16), 3));
          const x1 = s.sx + (s.tx - s.sx) * ease;
          const y1 = s.sy + (s.ty - s.sy) * ease;
          const x0 = s.sx + (s.tx - s.sx) * tailEase;
          const y0 = s.sy + (s.ty - s.sy) * tailEase;

          ctx.save();
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(x1, y1, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });

        if (active && elapsed < 1.6) {
          requestAnimationFrame(drawFrame);
        } else {
          ctx.clearRect(0, 0, rect.width, rect.height);
        }
      }
      requestAnimationFrame(drawFrame);
    }

    // -------------------------------------------------------------------------
    // GSAP Light-Beam Unfold & Particle Convergence Entrance Choreography
    // -------------------------------------------------------------------------
    if (window.gsap && !prefersReducedMotion && card) {
      runCardStreakBurst();
      const beam = card.querySelector(".card-reveal-beam");
      const tl = window.gsap.timeline();

      if (cardAura) {
        tl.fromTo(
          cardAura,
          { opacity: 0, scale: 0.88 },
          { opacity: 0.95, scale: 1.04, duration: 0.55, ease: "power2.out" }
        );
      }

      if (beam) {
        tl.set(beam, { opacity: 1, top: "2%" }, "<0.1");
      }

      tl.fromTo(
        card,
        {
          opacity: 0.92,
          clipPath: "inset(0% 0% 92% 0% round 24px)",
        },
        {
          opacity: 1,
          clipPath: "inset(0% 0% 0% 0% round 24px)",
          duration: 1.05,
          ease: "power2.inOut",
          clearProps: "clipPath",
        },
        "<"
      );

      if (beam) {
        tl.to(
          beam,
          { top: "99%", duration: 1.05, ease: "power2.inOut" },
          "<"
        ).to(beam, { opacity: 0, duration: 0.25, ease: "power2.out" });
      }

      if (cardAura) {
        tl.to(cardAura, { opacity: 0.38, duration: 0.9, ease: "power2.out" }, "-=0.6");
      }

      const items = card.querySelectorAll(
        ".brand-emblem, .card-heading, .card-subtitle, .field-group, .form-options, .submit-btn, .btn-ghost, .demo-inline"
      );
      tl.fromTo(
        items,
        { opacity: 0, y: 10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.05,
          ease: "power2.out",
          clearProps: "transform",
        },
        "-=0.72"
      );
    }

    // -------------------------------------------------------------------------
    // Top-Right Audio Mute / Unmute Toggle
    // -------------------------------------------------------------------------
    if (audioBtn) {
      const mutedIcon = audioBtn.querySelector(".icon-audio-muted");
      const activeIcon = audioBtn.querySelector(".icon-audio-active");

      audioBtn.addEventListener("click", () => {
        const isPlaying = aurora.toggleAudio();
        audioBtn.classList.toggle("is-active", isPlaying);
        audioBtn.setAttribute("aria-pressed", String(isPlaying));
        audioBtn.setAttribute(
          "aria-label",
          isPlaying ? "Mute ambient aurora sound" : "Unmute ambient aurora sound"
        );
        if (mutedIcon && activeIcon) {
          mutedIcon.style.display = isPlaying ? "none" : "block";
          activeIcon.style.display = isPlaying ? "block" : "none";
        }
      });
    }

    // -------------------------------------------------------------------------
    // Shared Input Focus & Keystroke-to-Sky Pulses
    // -------------------------------------------------------------------------
    const allInputs = document.querySelectorAll(".field-input");
    allInputs.forEach((input) => {
      input.addEventListener("focus", () => {
        if (card) card.classList.add("is-focused");
        aurora.setFocusState(true);
      });

      input.addEventListener("blur", () => {
        if (card && !card.contains(document.activeElement)) {
          card.classList.remove("is-focused");
          aurora.setFocusState(false);
        }
      });

      input.addEventListener("keydown", (e) => {
        if (e.key.length === 1 || e.key === "Backspace") {
          aurora.triggerKeystrokePulse();
        }
      });
    });

    // -------------------------------------------------------------------------
    // Shared Password Visibility Toggles
    // -------------------------------------------------------------------------
    document.querySelectorAll(".password-toggle").forEach((btn) => {
      const targetId = btn.dataset.target;
      const input = targetId ? document.getElementById(targetId) : null;
      if (!input) return;

      const eyeOpen = btn.querySelector(".icon-eye-open");
      const eyeClosed = btn.querySelector(".icon-eye-closed");

      btn.addEventListener("click", () => {
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        btn.setAttribute("aria-pressed", String(isHidden));
        btn.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
        if (eyeOpen && eyeClosed) {
          eyeOpen.style.display = isHidden ? "none" : "block";
          eyeClosed.style.display = isHidden ? "block" : "none";
        }
      });
    });

    // -------------------------------------------------------------------------
    // Validation & Feedback Helpers
    // -------------------------------------------------------------------------
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const statusBanner = document.getElementById("form-status-banner");

    function showBanner(type, text) {
      if (!statusBanner) return;
      statusBanner.textContent = text;
      statusBanner.className = `status-banner is-visible is-${type}`;
    }

    function clearBanner() {
      if (!statusBanner) return;
      statusBanner.textContent = "";
      statusBanner.className = "status-banner";
    }

    function setFieldError(input, errorEl, msg) {
      if (input) input.classList.add("is-invalid");
      if (errorEl) {
        errorEl.textContent = msg;
        errorEl.classList.add("is-visible");
      }
    }

    function clearFieldError(input, errorEl) {
      if (input) input.classList.remove("is-invalid");
      if (errorEl) {
        errorEl.textContent = "";
        errorEl.classList.remove("is-visible");
      }
    }

    function triggerCardErrorPulse() {
      aurora.triggerErrorGlow();
      if (!card) return;
      card.classList.add("is-error");
      setTimeout(() => card.classList.remove("is-error"), 900);

      if (window.gsap && !prefersReducedMotion) {
        window.gsap.fromTo(
          card,
          { x: -6 },
          { x: 0, duration: 0.42, ease: "elastic.out(1, 0.35)" }
        );
      }
    }

    // -------------------------------------------------------------------------
    // 1. Login Form
    // -------------------------------------------------------------------------
    const loginForm = document.getElementById("aurora-login-form");
    if (loginForm) {
      const emailInput = document.getElementById("id_username");
      const passwordInput = document.getElementById("id_password");
      const emailError = document.getElementById("email-error");
      const passwordError = document.getElementById("password-error");
      const submitBtn = document.getElementById("login-submit-btn");
      const submitLabel = document.getElementById("login-submit-label");
      const demoFillBtn = document.getElementById("demo-fill-btn");

      const validateLoginEmail = (strict = true) => {
        const val = emailInput.value.trim();
        if (!val) {
          if (strict) {
            setFieldError(emailInput, emailError, "Email address is required.");
            return false;
          }
          return true;
        }
        if (!emailRegex.test(val)) {
          setFieldError(emailInput, emailError, "Please enter a valid email address.");
          return false;
        }
        clearFieldError(emailInput, emailError);
        return true;
      };

      const validateLoginPassword = (strict = true) => {
        if (!passwordInput.value) {
          if (strict) {
            setFieldError(passwordInput, passwordError, "Password is required.");
            return false;
          }
          return true;
        }
        clearFieldError(passwordInput, passwordError);
        return true;
      };

      emailInput.addEventListener("input", () => {
        clearBanner();
        if (emailInput.classList.contains("is-invalid")) validateLoginEmail(false);
      });
      emailInput.addEventListener("blur", () => {
        if (emailInput.value.trim()) validateLoginEmail(true);
      });
      passwordInput.addEventListener("input", () => {
        clearBanner();
        if (passwordInput.classList.contains("is-invalid")) validateLoginPassword(false);
      });

      if (demoFillBtn) {
        demoFillBtn.addEventListener("click", () => {
          emailInput.value = demoFillBtn.dataset.email || "";
          passwordInput.value = demoFillBtn.dataset.password || "";
          clearFieldError(emailInput, emailError);
          clearFieldError(passwordInput, passwordError);
          clearBanner();
          aurora.triggerKeystrokePulse();
          emailInput.focus();
        });
      }

      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearBanner();

        if (!validateLoginEmail(true) || !validateLoginPassword(true)) {
          triggerCardErrorPulse();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.classList.add("is-loading");
        submitLabel.textContent = "Signing in...";
        aurora.setLoadingState(true);

        try {
          const response = await fetch(loginForm.action || window.location.href, {
            method: "POST",
            headers: {
              "X-Requested-With": "XMLHttpRequest",
              Accept: "application/json",
            },
            body: new FormData(loginForm),
          });
          const data = await response.json().catch(() => ({}));

          if (response.ok && data.success) {
            aurora.triggerSuccess();
            showBanner("success", data.message || "Welcome back.");
            submitLabel.textContent = "Welcome back";
            setTimeout(() => {
              window.location.href = data.redirect_url || "/";
            }, prefersReducedMotion ? 100 : 800);
            return;
          }

          aurora.setLoadingState(false);
          triggerCardErrorPulse();
          showBanner("error", data.error || "Invalid email or password.");
        } catch (err) {
          aurora.setLoadingState(false);
          triggerCardErrorPulse();
          showBanner("error", "Network error while signing in. Please try again.");
        }

        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
        submitLabel.textContent = "Sign in";
      });
    }

    // -------------------------------------------------------------------------
    // 2. Registration Form + Password Strength Meter
    // -------------------------------------------------------------------------
    const registerForm = document.getElementById("aurora-register-form");
    if (registerForm) {
      const nameInput = document.getElementById("id_full_name");
      const emailInput = document.getElementById("id_email");
      const pass1Input = document.getElementById("id_password1");
      const pass2Input = document.getElementById("id_password2");
      const termsInput = document.getElementById("id_accept_terms");

      const nameError = document.getElementById("full-name-error");
      const emailError = document.getElementById("reg-email-error");
      const pass1Error = document.getElementById("reg-password1-error");
      const pass2Error = document.getElementById("reg-password2-error");
      const termsError = document.getElementById("terms-error");

      const strengthFill = document.getElementById("strength-fill");
      const strengthLabel = document.getElementById("strength-label");
      const submitBtn = document.getElementById("register-submit-btn");
      const submitLabel = document.getElementById("register-submit-label");

      function updatePasswordStrength(val) {
        if (!strengthFill || !strengthLabel) return;
        let score = 0;
        if (val.length >= 8) score++;
        if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
        if (/\d/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;

        const levels = [
          { w: "0%", color: "transparent", text: "" },
          { w: "25%", color: "#f87171", text: "Weak" },
          { w: "50%", color: "#fbbf24", text: "Fair" },
          { w: "75%", color: "#38bdf8", text: "Good" },
          { w: "100%", color: "#34d399", text: "Strong" },
        ];
        const cfg = val ? levels[Math.max(1, score)] : levels[0];
        strengthFill.style.width = cfg.w;
        strengthFill.style.backgroundColor = cfg.color;
        strengthLabel.textContent = cfg.text;
        strengthLabel.style.color = cfg.color === "transparent" ? "" : cfg.color;
      }

      pass1Input.addEventListener("input", () => {
        updatePasswordStrength(pass1Input.value);
        if (pass1Input.classList.contains("is-invalid")) {
          clearFieldError(pass1Input, pass1Error);
        }
      });

      [nameInput, emailInput, pass2Input].forEach((el, idx) => {
        const errEls = [nameError, emailError, pass2Error];
        el.addEventListener("input", () => {
          clearBanner();
          clearFieldError(el, errEls[idx]);
        });
      });

      termsInput.addEventListener("change", () => {
        clearFieldError(null, termsError);
      });

      registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        clearBanner();

        let valid = true;
        if (!nameInput.value.trim()) {
          setFieldError(nameInput, nameError, "Full name is required.");
          valid = false;
        }
        if (!emailRegex.test(emailInput.value.trim())) {
          setFieldError(emailInput, emailError, "Please enter a valid email address.");
          valid = false;
        }
        if (pass1Input.value.length < 8) {
          setFieldError(pass1Input, pass1Error, "Password must be at least 8 characters.");
          valid = false;
        }
        if (pass2Input.value !== pass1Input.value) {
          setFieldError(pass2Input, pass2Error, "Passwords do not match.");
          valid = false;
        }
        if (!termsInput.checked) {
          setFieldError(null, termsError, "Please accept the terms and conditions.");
          valid = false;
        }

        if (!valid) {
          triggerCardErrorPulse();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.classList.add("is-loading");
        submitLabel.textContent = "Creating account...";
        aurora.setLoadingState(true);

        try {
          const response = await fetch(registerForm.action || window.location.href, {
            method: "POST",
            headers: {
              "X-Requested-With": "XMLHttpRequest",
              Accept: "application/json",
            },
            body: new FormData(registerForm),
          });
          const data = await response.json().catch(() => ({}));

          if (response.ok && data.success) {
            aurora.triggerSuccess();
            showBanner("success", data.message || "Account created!");
            submitLabel.textContent = "Welcome";
            setTimeout(() => {
              window.location.href = data.redirect_url || "/";
            }, prefersReducedMotion ? 100 : 800);
            return;
          }

          aurora.setLoadingState(false);
          triggerCardErrorPulse();
          if (data.errors) {
            if (data.errors.email) setFieldError(emailInput, emailError, data.errors.email[0]);
            if (data.errors.password1) setFieldError(pass1Input, pass1Error, data.errors.password1[0]);
            if (data.errors.password2) setFieldError(pass2Input, pass2Error, data.errors.password2[0]);
            if (data.errors.full_name) setFieldError(nameInput, nameError, data.errors.full_name[0]);
            if (data.errors.accept_terms) setFieldError(null, termsError, data.errors.accept_terms[0]);
          }
          showBanner("error", data.error || "Please review the highlighted fields.");
        } catch (err) {
          aurora.setLoadingState(false);
          triggerCardErrorPulse();
          showBanner("error", "Network error while creating account.");
        }

        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
        submitLabel.textContent = "Create account";
      });
    }

    // -------------------------------------------------------------------------
    // 3D Card Flip Between Login & Forgot Password Faces
    // -------------------------------------------------------------------------
    const loginFace = document.getElementById("login-face");
    const forgotFace = document.getElementById("forgot-face");
    const openForgotFlip = document.getElementById("open-forgot-flip");
    const forgotScreen1 = document.getElementById("forgot-screen-1");
    const forgotScreen2 = document.getElementById("forgot-screen-2");

    function flipCardFace(fromEl, toEl, onComplete) {
      if (!fromEl || !toEl) return;
      if (window.gsap && !prefersReducedMotion && card) {
        window.gsap.to(card, {
          rotateY: 90,
          scale: 0.96,
          duration: 0.22,
          ease: "power2.in",
          onComplete: () => {
            fromEl.classList.add("is-hidden");
            toEl.classList.remove("is-hidden");
            if (typeof onComplete === "function") onComplete();
            window.gsap.fromTo(
              card,
              { rotateY: -90, scale: 0.96 },
              {
                rotateY: 0,
                scale: 1,
                duration: 0.32,
                ease: "power2.out",
                clearProps: "transform",
              }
            );
          },
        });
      } else {
        fromEl.classList.add("is-hidden");
        toEl.classList.remove("is-hidden");
        if (typeof onComplete === "function") onComplete();
      }
    }

    if (openForgotFlip && loginFace && forgotFace) {
      openForgotFlip.addEventListener("click", (e) => {
        e.preventDefault();
        if (forgotScreen1 && forgotScreen2) {
          forgotScreen1.classList.remove("is-hidden");
          forgotScreen2.classList.add("is-hidden");
        }
        flipCardFace(loginFace, forgotFace, () => {
          const resetInput = document.getElementById("id_reset_email");
          if (resetInput) resetInput.focus();
        });
      });
    }

    document.querySelectorAll(".js-back-to-login").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!loginFace || !forgotFace) return;
        flipCardFace(forgotFace, loginFace, () => {
          const emailInput = document.getElementById("id_username");
          if (emailInput) emailInput.focus();
        });
      });
    });

    // -------------------------------------------------------------------------
    // 3. Forgot Password Two-Screen Flow
    // -------------------------------------------------------------------------
    const forgotForm = document.getElementById("aurora-forgot-form");
    if (forgotForm) {
      const emailInput = document.getElementById("id_reset_email");
      const emailError = document.getElementById("reset-email-error");
      const forgotBanner = document.getElementById("forgot-status-banner") || statusBanner;
      const submitBtn = document.getElementById("forgot-submit-btn");
      const submitLabel = document.getElementById("forgot-submit-label");
      const screen1 = document.getElementById("forgot-screen-1");
      const screen2 = document.getElementById("forgot-screen-2");
      const sentEmailDisplay = document.getElementById("sent-email-display");

      emailInput.addEventListener("input", () => {
        if (forgotBanner) {
          forgotBanner.textContent = "";
          forgotBanner.className = "status-banner";
        }
        clearFieldError(emailInput, emailError);
      });

      forgotForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (forgotBanner) {
          forgotBanner.textContent = "";
          forgotBanner.className = "status-banner";
        }

        const val = emailInput.value.trim();
        if (!emailRegex.test(val)) {
          setFieldError(emailInput, emailError, "Please enter a valid email address.");
          triggerCardErrorPulse();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.classList.add("is-loading");
        submitLabel.textContent = "Sending link...";
        aurora.setLoadingState(true);

        try {
          const response = await fetch(forgotForm.action || window.location.href, {
            method: "POST",
            headers: {
              "X-Requested-With": "XMLHttpRequest",
              Accept: "application/json",
            },
            body: new FormData(forgotForm),
          });
          const data = await response.json().catch(() => ({}));

          if (response.ok && data.success) {
            aurora.triggerSuccess();
            if (sentEmailDisplay) sentEmailDisplay.textContent = data.email || val;
            if (screen1 && screen2) {
              flipCardFace(screen1, screen2);
            }
            submitBtn.disabled = false;
            submitBtn.classList.remove("is-loading");
            submitLabel.textContent = "Send reset link";
            return;
          }

          aurora.setLoadingState(false);
          triggerCardErrorPulse();
          if (forgotBanner) {
            forgotBanner.textContent = data.error || "Unable to process request.";
            forgotBanner.className = "status-banner is-visible is-error";
          }
        } catch (err) {
          aurora.setLoadingState(false);
          triggerCardErrorPulse();
          if (forgotBanner) {
            forgotBanner.textContent = "Network error. Please try again.";
            forgotBanner.className = "status-banner is-visible is-error";
          }
        }

        submitBtn.disabled = false;
        submitBtn.classList.remove("is-loading");
        submitLabel.textContent = "Send reset link";
      });
    }
  });
})();
