/* =====================================================
   INTERVIA
   Main JavaScript
===================================================== */


/* =====================================================
   ELEMENTS
===================================================== */

const navbar =
    document.getElementById("navbar");

const mobileMenuBtn =
    document.getElementById("mobileMenuBtn");

const navMenu =
    document.getElementById("navMenu");
const mobileGuestActions =
    document.getElementById("mobileGuestActions");

const mobileProfileActions =
    document.getElementById("mobileProfileActions");

const mobileProfileButton =
    document.getElementById("mobileProfileButton");

const mobileLogin =
    mobileGuestActions?.querySelector('a[href="login.html"]');

const mobileSignup =
    mobileGuestActions?.querySelector('a[href="signup.html"]');
const joinModal =
    document.getElementById("joinModal");

const interviewCode =
    document.getElementById("interviewCode");

const modalMessage =
    document.getElementById("modalMessage");


/* =====================================================
   NAVBAR SCROLL EFFECT
===================================================== */

window.addEventListener("scroll", () => {

    if (!navbar) return;

    if (window.scrollY > 20) {

        navbar.classList.add("scrolled");

    } else {

        navbar.classList.remove("scrolled");

    }

});


/* =====================================================
   MOBILE MENU
===================================================== */

if (mobileMenuBtn && navMenu) {

    mobileMenuBtn.addEventListener("click", () => {

        mobileMenuBtn.classList.toggle("active");

        navMenu.classList.toggle("active");

    });

}


/* =====================================================
   CLOSE MOBILE MENU AFTER CLICKING LINK
===================================================== */

const navLinks =
    document.querySelectorAll(".nav-link");

navLinks.forEach(link => {

    link.addEventListener("click", () => {

        if (mobileMenuBtn && navMenu) {

            mobileMenuBtn.classList.remove("active");

            navMenu.classList.remove("active");

        }

    });

});


/* =====================================================
   CREATE INTERVIEW
===================================================== */

function startInterview() {

    const loggedInUser =
        localStorage.getItem("interviaUserEmail");

    // User must be logged in
    if (!loggedInUser) {

        showNotification(
            "Please login before creating an interview."
        );

        setTimeout(() => {

            window.location.href =
                "login.html";

        }, 800);

        return;
    }

    // User is logged in
    // Open the actual interview creation page
    window.location.href =
        "interview-create.html";
}


/* =====================================================
   JOIN INTERVIEW MODAL
===================================================== */

function openJoinModal() {

    if (!joinModal) return;

    joinModal.classList.add("active");

    document.body.style.overflow =
        "hidden";


    if (interviewCode) {

        setTimeout(() => {

            interviewCode.focus();

        }, 200);

    }

}


/* =====================================================
   CLOSE JOIN INTERVIEW MODAL
===================================================== */

function closeJoinModal(event) {

    if (!joinModal) return;


    /*
       Close only when clicking
       the dark background.
    */

    if (
        event &&
        event.target !== joinModal
    ) {

        return;

    }


    joinModal.classList.remove("active");

    document.body.style.overflow =
        "";


    if (modalMessage) {

        modalMessage.textContent = "";

    }


    if (interviewCode) {

        interviewCode.value = "";

    }

}


/* =====================================================
   JOIN INTERVIEW
===================================================== */

async function joinInterview() {

    if (!interviewCode) return;

    let code =
        interviewCode.value
            .trim()
            .toUpperCase();

    if (code.length === 0) {

        showModalMessage(
            "Please enter an interview code.",
            "error"
        );

        return;
    }

    if (!/^INT-[A-Z0-9]{6}$/.test(code)) {

        showModalMessage(
            "Please enter a valid interview code.",
            "error"
        );

        return;
    }

    showModalMessage(
        "Checking interview code...",
        "success"
    );

    try {

       const {
    data: { session }
} = await supabaseClient.auth.getSession();

if (!session) {
    showModalMessage(
        "Please login before joining the interview.",
        "error"
    );
    return;
}

const response =
    await fetch(
       `https://intervia-backend-m3ck.onrender.com/api/interviews/${encodeURIComponent(code)}`,
        {
            headers: {
                Authorization:
                    "Bearer " + session.access_token
            }
        }
    );

        const result =
            await response.json();

        if (!response.ok) {

            showModalMessage(
                "Interview not found. Please check the code.",
                "error"
            );

            return;
        }

        const interview =
            result.interview;

        if (!interview) {

            showModalMessage(
                "Interview not found. Please check the code.",
                "error"
            );

            return;
        }

        // =========================================
// START INTERVIEW WHEN JOINING BY ID
// =========================================

if (interview.status === "Scheduled") {
    const joinResponse =
        await fetch(
            `https://intervia-backend-m3ck.onrender.com/api/interviews/join/` +
            encodeURIComponent(
                result.joinToken
            ),
            {
                headers: {
                    Authorization:
                        "Bearer " +
                        session.access_token
                }
            }
        );

    const joinResult =
        await joinResponse.json();

    if (!joinResponse.ok) {
        throw new Error(
            joinResult.message ||
            "Unable to start interview."
        );
    }
}

        /*
           Store the interview for the
           candidate's current session.
        */
       sessionStorage.setItem(
    "interviaCurrentInterview",
    JSON.stringify({
        interview: interview,

        joinToken:
            result.joinToken,

        participantRole:
            "Candidate"
    })
);

        showModalMessage(
            "Interview found. Joining...",
            "success"
        );

        setTimeout(() => {

            window.location.href =
    `interview-room.html?token=${encodeURIComponent(result.joinToken)}`;

        }, 700);

    }
    catch (error) {

        console.error(
            "Join interview error:",
            error
        );

        showModalMessage(
            "Unable to connect to the interview server.",
            "error"
        );
    }
}


/* =====================================================
   MODAL MESSAGE
===================================================== */

function showModalMessage(message, type) {

    if (!modalMessage) return;


    modalMessage.textContent =
        message;


    if (type === "error") {

        modalMessage.style.color =
            "#dc2626";

    } else {

        modalMessage.style.color =
            "#16a34a";

    }

}


/* =====================================================
   NOTIFICATION
===================================================== */

function showNotification(message) {

    const notification =
        document.createElement("div");


    notification.className =
        "site-notification";


    notification.innerHTML = `

        <div class="notification-icon">
            ✓
        </div>

        <div>

            <strong>
                Intervia
            </strong>

            <p>
                ${message}
            </p>

        </div>

        <button
            onclick="this.parentElement.remove()"
            aria-label="Close notification"
            type="button"
        >
            ×
        </button>

    `;


    document.body.appendChild(
        notification
    );


    setTimeout(() => {

        notification.classList.add(
            "show"
        );

    }, 10);


    setTimeout(() => {

        notification.classList.remove(
            "show"
        );


        setTimeout(() => {

            if (notification.parentElement) {

                notification.remove();

            }

        }, 300);

    }, 4000);

}


/* =====================================================
   CLOSE MODALS / MENU WITH ESCAPE
===================================================== */

document.addEventListener(
    "keydown",
    event => {

        if (event.key !== "Escape") return;


        /* Close Join Interview */

        if (
            joinModal &&
            joinModal.classList.contains("active")
        ) {

            joinModal.classList.remove(
                "active"
            );

            document.body.style.overflow =
                "";

        }


        /* Close mobile navigation */

        if (navMenu) {

            navMenu.classList.remove(
                "active"
            );

        }


        if (mobileMenuBtn) {

            mobileMenuBtn.classList.remove(
                "active"
            );

        }


        /* Close user dropdown */

        if (
            typeof userDropdown !== "undefined" &&
            userDropdown
        ) {

            userDropdown.classList.remove(
                "active"
            );

        }


        /* Close profile modal */

        if (
            typeof profileModal !== "undefined" &&
            profileModal &&
            profileModal.classList.contains("active")
        ) {

            closeProfile();

        }

    }
);


/* =====================================================
   ADD NOTIFICATION STYLES
===================================================== */

const notificationStyles =
    document.createElement("style");


notificationStyles.textContent = `

    .site-notification {

        position: fixed;

        right: 22px;

        bottom: 22px;

        z-index: 6000;

        width: min(
            380px,
            calc(100% - 30px)
        );

        display: flex;

        align-items: center;

        gap: 12px;

        padding: 15px;

        background: white;

        border: 1px solid #e2e8f0;

        border-radius: 13px;

        box-shadow:
            0 20px 50px
            rgba(15, 23, 42, 0.15);

        opacity: 0;

        transform:
            translateY(15px);

        transition:
            opacity 0.3s ease,
            transform 0.3s ease;

    }


    .site-notification.show {

        opacity: 1;

        transform:
            translateY(0);

    }


    .notification-icon {

        width: 34px;

        height: 34px;

        flex-shrink: 0;

        display: grid;

        place-items: center;

        border-radius: 9px;

        background: #f0fdf4;

        color: #16a34a;

        font-weight: 800;

    }


    .site-notification strong {

        display: block;

        font-size: 12px;

        color: #0f172a;

    }


    .site-notification p {

        margin-top: 2px;

        margin-bottom: 0;

        color: #64748b;

        font-size: 11px;

        line-height: 1.4;

    }


    .site-notification button {

        margin-left: auto;

        width: 26px;

        height: 26px;

        border: none;

        background: transparent;

        color: #94a3b8;

        font-size: 18px;

        cursor: pointer;

    }

`;


document.head.appendChild(
    notificationStyles
);


/* =====================================================
   LEARN & PRACTICE
===================================================== */

function startPractice(category) {

    window.location.href =
        `practice.html?category=${encodeURIComponent(category)}`;

}


/* =====================================================
   AUTHENTICATION
===================================================== */


/* =====================================================
   SHOW / HIDE PASSWORD
===================================================== */

function togglePassword(
    inputId,
    button
) {

    const input =
        document.getElementById(
            inputId
        );


    if (!input) return;


    if (input.type === "password") {

        input.type = "text";

        if (button) {

            button.textContent =
                "Hide";

        }

    } else {

        input.type = "password";

        if (button) {

            button.textContent =
                "Show";

        }

    }

}

/* =====================================================
   FORGOT PASSWORD
===================================================== */
function forgotPassword() {

    const modal =
        document.getElementById(
            "forgotPasswordModal"
        );

    if (!modal) {
        console.error(
            "Forgot password modal not found."
        );
        return;
    }

    modal.style.display = "flex";

    document.getElementById(
        "forgotEmailSection"
    ).style.display = "block";

    document.getElementById(
        "forgotOtpSection"
    ).style.display = "none";

    document.getElementById(
        "forgotPasswordSection"
    ).style.display = "none";

    document.getElementById(
        "forgotEmail"
    ).value = "";

    document.getElementById(
        "forgotOtp"
    ).value = "";

    document.getElementById(
        "forgotNewPassword"
    ).value = "";

    document.getElementById(
        "forgotConfirmPassword"
    ).value = "";
}

async function sendForgotPasswordCode() {

    const emailInput =
        document.getElementById("forgotEmail");

    const email =
        emailInput.value.trim();

    if (!email) {
        showNotification(
            "Please enter your email address."
        );
        return;
    }

    const {
        error
    } =
        await supabaseClient.auth.signInWithOtp({
            email: email,
            options: {
                shouldCreateUser: false
            }
        });

    if (error) {

        console.error(
            "Password recovery error:",
            error
        );

        showNotification(
            "Unable to send verification code. Please check your email and try again."
        );

        return;
    }

    document.getElementById(
        "forgotEmailSection"
    ).style.display = "none";

    document.getElementById(
        "forgotOtpSection"
    ).style.display = "block";

    showNotification(
        "Verification code sent to your email."
    );
}

async function verifyForgotPasswordCode() {

    const email =
        document.getElementById(
            "forgotEmail"
        ).value.trim();

    const otp =
        document.getElementById(
            "forgotOtp"
        ).value.trim();

    if (!email) {

        showNotification(
            "Email address is missing."
        );

        return;
    }

    if (!/^\d{6}$/.test(otp)) {

        showNotification(
            "Please enter the 6-digit verification code."
        );

        return;
    }

    const {
        data,
        error
    } =
        await supabaseClient.auth.verifyOtp({
            email: email,
            token: otp,
            type: "email"
        });

    if (error) {

        console.error(
            "OTP verification error:",
            error
        );

        showNotification(
            "Invalid or expired verification code."
        );

        return;
    }

    document.getElementById(
        "forgotOtpSection"
    ).style.display = "none";

    document.getElementById(
        "forgotPasswordSection"
    ).style.display = "block";

    showNotification(
        "Verification successful. Enter your new password."
    );
}
async function updateForgotPassword() {

    const newPassword =
        document.getElementById(
            "forgotNewPassword"
        ).value;

    const confirmPassword =
        document.getElementById(
            "forgotConfirmPassword"
        ).value;

    if (!newPassword || !confirmPassword) {

        showNotification(
            "Please enter and confirm your new password."
        );

        return;
    }

    if (newPassword.length < 8) {

        showNotification(
            "Password must contain at least 8 characters."
        );

        return;
    }

    if (newPassword !== confirmPassword) {

        showNotification(
            "Passwords do not match."
        );

        return;
    }

    const {
        error
    } =
        await supabaseClient.auth.updateUser({
            password: newPassword
        });

    if (error) {

        console.error(
            "Password update error:",
            error
        );

        showNotification(
            "Unable to update password. Please try again."
        );

        return;
    }

    showNotification(
        "Password updated successfully."
    );

    setTimeout(() => {

        closeForgotPasswordModal();

        window.location.href =
            "login.html";

    }, 1200);
}

function closeForgotPasswordModal() {

    const modal =
        document.getElementById(
            "forgotPasswordModal"
        );

    if (!modal) return;

    modal.style.display = "none";
}
/* =====================================================
   GOOGLE LOGIN
===================================================== */

async function loginWithGoogle() {

    const { error } =
        await supabaseClient.auth.signInWithOAuth({
            provider: "google",
            options: {
                redirectTo:
                    window.location.origin + "/index.html"
            }
        });

    if (error) {
        console.error(
            "Google login error:",
            error
        );

        showNotification(
            "Google login failed. Please try again."
        );
    }
}

/* =====================================================
   LOGIN FORM
===================================================== */

const loginForm =
    document.getElementById("loginForm");


if (loginForm) {

    loginForm.addEventListener(
        "submit",
          async function (event)  {

            event.preventDefault();


            const emailInput =
                document.getElementById(
                    "loginEmail"
                );


            const passwordInput =
                document.getElementById(
                    "loginPassword"
                );


            const error =
                document.getElementById(
                    "loginError"
                );


            const email =
                emailInput
                    ? emailInput.value.trim()
                    : "";


            const password =
                passwordInput
                    ? passwordInput.value
                    : "";


            /* Clear previous error */

            if (error) {

                error.style.display =
                    "none";

                error.textContent =
                    "";

            }


            /* Validate email */

            if (!email) {

                if (error) {

                    error.textContent =
                        "Please enter your email address.";

                    error.style.display =
                        "block";

                }

                return;

            }


            /* Validate password */

            if (!password) {

                if (error) {

                    error.textContent =
                        "Please enter your password.";

                    error.style.display =
                        "block";

                }

                return;

            }

/* ======================================
   SUPABASE LOGIN
====================================== */

const {
    data,
    error: authError
} = await supabaseClient.auth.signInWithPassword({
    email: email,
    password: password
});

if (authError) {

    if (error) {
        error.textContent =
            authError.message;

        error.style.display =
            "block";
    }

    return;
}

const user = data.user;

if (!user) {

    if (error) {
        error.textContent =
            "Unable to login.";

        error.style.display =
            "block";
    }

    return;
}


/* ======================================
   GET USER PROFILE
====================================== */

const {
    data: profile,
    error: profileError
} = await supabaseClient
    .from("users")
    .select("name, role")
    .eq("id", user.id)
    .single();

if (profileError) {

    console.error(
        "Profile fetch error:",
        profileError
    );

}


/* ======================================
   SAVE LOGIN INFORMATION
====================================== */

localStorage.setItem(
    "interviaUserEmail",
    user.email
);

localStorage.setItem(
    "interviaUserId",
    user.id
);

localStorage.setItem(
    "interviaUserName",
    profile?.name || "User"
);

localStorage.setItem(
    "interviaUserRole",
    profile?.role || "Student"
);


            /* ======================================
               SAVE LOGIN STATE
            ====================================== */

            localStorage.setItem(
                "interviaUserEmail",
                email
            );


            /* ======================================
               LOGIN SUCCESS
            ====================================== */

            showNotification(
                "Login successful! Welcome to Intervia."
            );


            /*
               Automatically go to homepage.
            */

            setTimeout(() => {

                window.location.href =
                    "index.html";

            }, 800);

        }
    );

}


/* =====================================================
   SIGNUP FORM
===================================================== */

const signupForm =
    document.getElementById("signupForm");


if (signupForm) {

    signupForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            const nameInput =
                document.getElementById(
                    "signupName"
                );


            const emailInput =
                document.getElementById(
                    "signupEmail"
                );


            const roleInput =
                document.getElementById(
                    "signupRole"
                );


            const passwordInput =
                document.getElementById(
                    "signupPassword"
                );


            const confirmPasswordInput =
                document.getElementById(
                    "confirmPassword"
                );


            const error =
                document.getElementById(
                    "signupError"
                );


            const success =
                document.getElementById(
                    "signupSuccess"
                );


            const name =
                nameInput
                    ? nameInput.value.trim()
                    : "";


            const email =
                emailInput
                    ? emailInput.value.trim()
                    : "";


            const role =
                roleInput
                    ? roleInput.value
                    : "";


            const password =
                passwordInput
                    ? passwordInput.value
                    : "";


            const confirmPassword =
                confirmPasswordInput
                    ? confirmPasswordInput.value
                    : "";


            /* Clear previous error */

            if (error) {

                error.style.display =
                    "none";

                error.textContent =
                    "";

            }


            /* ======================================
               REQUIRED FIELDS
            ====================================== */

            if (
                !name ||
                !email ||
                !role ||
                !password ||
                !confirmPassword
            ) {

                if (error) {

                    error.textContent =
                        "Please fill in all required fields.";

                    error.style.display =
                        "block";

                }

                return;

            }


            /* ======================================
               PASSWORD LENGTH
            ====================================== */

            if (password.length < 8) {

                if (error) {

                    error.textContent =
                        "Password must contain at least 8 characters.";

                    error.style.display =
                        "block";

                }

                return;

            }


            /* ======================================
               PASSWORD MATCH
            ====================================== */

            if (
                password !==
                confirmPassword
            ) {

                if (error) {

                    error.textContent =
                        "Passwords do not match.";

                    error.style.display =
                        "block";

                }

                return;

            }

/* ======================================
   CREATE SUPABASE AUTH ACCOUNT
====================================== */

const {
    data,
    error: authError
} = await supabaseClient.auth.signUp({
    email: email,
    password: password
});

if (authError) {

    if (error) {
        error.textContent =
            authError.message;

        error.style.display =
            "block";
    }

    return;
}

const user = data.user;

if (!user) {

    if (error) {
        error.textContent =
            "Unable to create account.";

        error.style.display =
            "block";
    }

    return;
}


/* ======================================
   SAVE USER PROFILE TO SUPABASE
====================================== */

const {
    error: profileError
} = await supabaseClient
    .from("users")
    .insert({
        id: user.id,
        name: name,
        email: email,
        role: role
    });

if (profileError) {

    console.error(
        "Profile creation error:",
        profileError
    );

    if (error) {
        error.textContent =
            "Account created, but profile could not be saved.";

        error.style.display =
            "block";
    }

    return;
}


/* ======================================
   SAVE FRONTEND USER INFORMATION
====================================== */

localStorage.setItem(
    "interviaUserName",
    name
);

localStorage.setItem(
    "interviaUserRole",
    role
);

localStorage.setItem(
    "interviaSignupEmail",
    email
);

localStorage.setItem(
    "interviaUserEmail",
    email
);

localStorage.setItem(
    "interviaUserId",
    user.id
);


            /* ======================================
               SUCCESS MESSAGE
            ====================================== */

            if (signupForm) {

                signupForm.style.display =
                    "none";

            }


            if (success) {

                success.style.display =
                    "block";


                success.scrollIntoView({

                    behavior: "smooth",

                    block: "center"

                });

            } else {

                showNotification(
                    "Account created successfully!"
                );


                setTimeout(() => {

                    window.location.href =
                        "login.html";

                }, 1200);

            }

        }
    );

}
/* =====================================================
   HANDLE GOOGLE LOGIN PROFILE
===================================================== */

async function handleGoogleLogin() {

    const {
        data: {
            session
        }
    } = await supabaseClient.auth.getSession();

    if (!session || !session.user) {
        return;
    }

    const user = session.user;

    const {
        data: profile,
        error: profileError
    } = await supabaseClient
        .from("users")
        .select("name, email, role")
        .eq("id", user.id)
        .maybeSingle();

   if (profileError) {
    console.error(
        "Google profile error:",
        profileError
    );
}

    let name =
        profile?.name ||
        user.user_metadata?.full_name ||
        user.user_metadata?.name ||
        "User";

    let email =
        profile?.email ||
        user.email ||
        "";

    let role =
        profile?.role ||
        "candidate";

    localStorage.setItem(
        "interviaUserName",
        name
    );

    localStorage.setItem(
        "interviaUserEmail",
        email
    );

    localStorage.setItem(
        "interviaUserRole",
        role
    );

    localStorage.setItem(
        "interviaUserId",
        user.id
    );

    updateUserProfile();
}

handleGoogleLogin();


/* =====================================================
   GET LOGGED-IN USER
===================================================== */

function getLoggedInUser() {

    const email =
        localStorage.getItem(
            "interviaUserEmail"
        );


    return email;

}


/* =====================================================
   USER PROFILE ELEMENTS
===================================================== */

const guestActions =
    document.getElementById(
        "guestActions"
    );


const userProfile =
    document.getElementById(
        "userProfile"
    );


const userAvatar =
    document.getElementById(
        "userAvatar"
    );


const userDropdown =
    document.getElementById(
        "userDropdown"
    );


const dropdownAvatar =
    document.getElementById(
        "dropdownAvatar"
    );


const dropdownName =
    document.getElementById(
        "dropdownName"
    );


const dropdownEmail =
    document.getElementById(
        "dropdownEmail"
    );


const dropdownRole =
    document.getElementById(
        "dropdownRole"
    );


/* =====================================================
   UPDATE USER PROFILE
===================================================== */

function updateUserProfile() {

    /*
       If the current page doesn't have
       the authentication navbar,
       stop here.
    */

    if (
        !guestActions ||
        !userProfile
    ) {

        return;

    }


    const email =
        getLoggedInUser();


    /* ==========================================
       USER IS LOGGED IN
    ========================================== */

    if (email) {

        /*
           Hide Login / Signup.
        */

        guestActions.style.display =
            "none";


        /*
           Show profile avatar.
        */

        userProfile.style.display =
            "flex";

        if (mobileLogin) mobileLogin.style.display = "none";
if (mobileSignup) mobileSignup.style.display = "none";
if (mobileProfileActions) mobileProfileActions.style.display = "flex";


        /*
           Get saved information.
        */

        const name =
            localStorage.getItem(
                "interviaUserName"
            ) ||
            "User";


        const role =
            localStorage.getItem(
                "interviaUserRole"
            ) ||
            "Student";


        /*
           Use first letter of the user's name.

           Example:

           Balu Mahenthra

           becomes:

           B
        */

        const firstLetter =
            name
                .trim()
                .charAt(0)
                .toUpperCase();


        /*
           IMPORTANT:

           Only the letter is shown
           in the navbar.

           Email is NOT displayed
           beside the avatar.
        */

        if (userAvatar) {

            userAvatar.textContent =
                firstLetter;

        }


        /*
           Dropdown information.
        */

        if (dropdownAvatar) {

            dropdownAvatar.textContent =
                firstLetter;

        }


        if (dropdownName) {

            dropdownName.textContent =
                name;

        }


        if (dropdownEmail) {

            dropdownEmail.textContent =
                email;

        }


        if (dropdownRole) {

            dropdownRole.textContent =
                role;

        }

    }


    /* ==========================================
       USER IS NOT LOGGED IN
    ========================================== */

    else {

        guestActions.style.display =
            "flex";


        userProfile.style.display =
            "none";

        if (mobileLogin) mobileLogin.style.display = "";
if (mobileSignup) mobileSignup.style.display = "";
if (mobileProfileActions) mobileProfileActions.style.display = "none";

    }

}


/* =====================================================
   USER DROPDOWN
===================================================== */

if (
    userAvatar &&
    userDropdown
) {

    userAvatar.addEventListener(
        "click",
        function (event) {

            event.stopPropagation();


            userDropdown.classList.toggle(
                "active"
            );

        }
    );

}


/* =====================================================
   CLOSE USER DROPDOWN
===================================================== */

document.addEventListener(
    "click",
    function (event) {

        if (
            userDropdown &&
            userAvatar
        ) {

            if (
                !userDropdown.contains(
                    event.target
                ) &&
                !userAvatar.contains(
                    event.target
                )
            ) {

                userDropdown.classList.remove(
                    "active"
                );

            }

        }

    }
);


/* =====================================================
   PROFILE MODAL ELEMENTS
===================================================== */

const profileModal =
    document.getElementById(
        "profileModal"
    );


const profileOverlay =
    document.getElementById(
        "profileOverlay"
    );


const profileClose =
    document.getElementById(
        "profileClose"
    );


const profileCloseButton =
    document.getElementById(
        "profileCloseButton"
    );


const profileButton =
    document.getElementById(
        "profileButton"
    );


/* =====================================================
   OPEN PROFILE
===================================================== */

function openProfile() {

    if (!profileModal) return;


    /*
       Get latest saved user details.
    */

    const name =
        localStorage.getItem(
            "interviaUserName"
        ) ||
        "User";


    const email =
        localStorage.getItem(
            "interviaUserEmail"
        ) ||
        "Not available";


    const role =
        localStorage.getItem(
            "interviaUserRole"
        ) ||
        "Student";


    /*
       First letter.
    */

    const firstLetter =
        name
            .trim()
            .charAt(0)
            .toUpperCase();


    /*
       Profile modal elements.
    */

    const profileName =
        document.getElementById(
            "profileName"
        );


    const profileEmail =
        document.getElementById(
            "profileEmail"
        );


    const profileRole =
        document.getElementById(
            "profileRole"
        );


    const profileAvatar =
        document.getElementById(
            "profileAvatar"
        );


    /*
       Fill profile information.
    */

    if (profileName) {

        profileName.textContent =
            name;

    }


    if (profileEmail) {

        profileEmail.textContent =
            email;

    }


    if (profileRole) {

        profileRole.textContent =
            role;

    }


    if (profileAvatar) {

        profileAvatar.textContent =
            firstLetter;

    }


    /*
       Open modal.
    */

    profileModal.classList.add(
        "active"
    );


    profileModal.setAttribute(
        "aria-hidden",
        "false"
    );




    /*
       Close dropdown.
    */

    if (userDropdown) {

        userDropdown.classList.remove(
            "active"
        );

    }

}


/* =====================================================
   CLOSE PROFILE
===================================================== */

function closeProfile() {

    if (!profileModal) return;


    profileModal.classList.remove(
        "active"
    );


    profileModal.setAttribute(
        "aria-hidden",
        "true"
    );


 

}


/* =====================================================
   PROFILE BUTTON
===================================================== */

if (profileButton) {

    profileButton.addEventListener(
        "click",
        function () {

            openProfile();

        }
    );

}


/* =====================================================
   PROFILE CLOSE BUTTON
===================================================== */

if (profileClose) {

    profileClose.addEventListener(
        "click",
        function () {

            closeProfile();

        }
    );

}


if (profileCloseButton) {

    profileCloseButton.addEventListener(
        "click",
        function () {

            closeProfile();

        }
    );

}


/* =====================================================
   PROFILE OVERLAY
===================================================== */

if (profileOverlay) {

    profileOverlay.addEventListener(
        "click",
        function () {

            closeProfile();

        }
    );

}




/* =====================================================
   LOGOUT
===================================================== */
async function logout() {

    /* ==============================
       LOGOUT FROM SUPABASE
    ============================== */

    try {

        const { error } =
            await supabaseClient.auth.signOut();

        if (error) {
            console.error(
                "Supabase logout error:",
                error
            );
        }

    } catch (err) {

        console.error(
            "Logout error:",
            err
        );

    }


    /* ==============================
       CLEAR LOCAL LOGIN INFORMATION
    ============================== */

    localStorage.removeItem(
        "interviaUserEmail"
    );

    localStorage.removeItem(
        "interviaUserId"
    );

    localStorage.removeItem(
        "interviaUserName"
    );

    localStorage.removeItem(
        "interviaUserRole"
    );

    localStorage.removeItem(
        "interviaSignupEmail"
    );


    /* ==============================
       CLOSE DROPDOWN
    ============================== */

    if (userDropdown) {

        userDropdown.classList.remove(
            "active"
        );

    }


    /* ==============================
       RETURN TO HOME
    ============================== */

    window.location.href =
        "index.html";
}


/* =====================================================
   BACK TO HOME
===================================================== */

function goHome() {

    window.location.href =
        "index.html";

}


/* =====================================================
   INITIALIZE USER PROFILE
===================================================== */

updateUserProfile();

// ==========================================
// PROFILE MODAL
// ==========================================


/* =====================================================
   END OF MAIN JAVASCRIPT
===================================================== */