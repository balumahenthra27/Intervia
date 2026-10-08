   require("dotenv").config({
    path: __dirname + "/.env"
});

    const express = require("express");
    const cors = require("cors");
    const { execFile } = require("child_process");
    const fs = require("fs");
    const path = require("path");
    const crypto = require("crypto");
    const { Resend } = require("resend");
    const os = require("os");
    const { createClient } = require("@supabase/supabase-js");
    const { Server } = require("socket.io");

    const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SECRET_KEY
    );
    const resend = new Resend(process.env.RESEND_API_KEY);


   
const app = express();
const https = require("https");

const server = require("http").createServer(app);

const io =
    new Server(server, {
        cors: {
            origin: "*"
        }
    });
    const PORT = process.env.PORT || 5000;

   app.use(
    cors({
        origin: "https://intervia-frontend.onrender.com",
        methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"]
    })
);
    app.use(express.json());

    // =========================================
// WEBRTC SIGNALING
// =========================================

io.on(
    "connection",
    (socket) => {

        console.log(
            "Socket connected:",
            socket.id
        );


        socket.on(
            "join-room",
            (roomId) => {

                socket.join(roomId);

                console.log(
                    `Socket ${socket.id} joined room ${roomId}`
                );


                socket.to(roomId).emit(
                    "user-joined",
                    socket.id
                );

            }
        );

        // =========================================
// CANDIDATE TAB SWITCH DETECTION
// =========================================

socket.on(
    "candidate-tab-switched",
    ({ roomId, count }) => {

        socket.to(roomId).emit(
            "candidate-tab-switched",
            {
                count: count
            }
        );

        console.log(
            `Candidate switched tab in room ${roomId}. Count: ${count}`
        );
    }
);


socket.on(
    "candidate-tab-returned",
    ({ roomId }) => {

        socket.to(roomId).emit(
            "candidate-tab-returned"
        );

        console.log(
            `Candidate returned to interview in room ${roomId}`
        );
    }
);

        socket.on(
    "code-change",
    (data) => {

        socket.to(data.roomId).emit(
            "code-change",
            data.code
        );

    }
);

// =========================================
// LANGUAGE CHANGE SYNC
// =========================================

socket.on(
    "language-change",
    (data) => {

        console.log(
            "Language change received:",
            data
        );

      socket.to(data.roomId).emit(
    "language-change",
    {
        language: data.language
    }
);

    }
);

// =========================================
// COMPILER OUTPUT SYNC
// =========================================

socket.on(
    "compiler-output",
    ({ roomId, output }) => {

        socket.to(roomId).emit(
            "compiler-output",
            {
                output: output
            }
        );

        console.log(
            "Compiler output sent to room:",
            roomId
        );

    }
);




// =========================================
// INTERVIEW ENDED SYNC
// =========================================

socket.on(
    "interview-ended",
    ({ roomId }) => {

        socket.to(roomId).emit(
            "interview-ended"
        );

        console.log(
            "Interview ended for room:",
            roomId
        );

    }
);


        socket.on(
            "offer",
            ({ roomId, offer }) => {

                socket.to(roomId).emit(
                    "offer",
                    offer
                );

            }
        );


        socket.on(
            "answer",
            ({ roomId, answer }) => {

                socket.to(roomId).emit(
                    "answer",
                    answer
                );

            }
        );


        socket.on(
            "ice-candidate",
            ({ roomId, candidate }) => {

                socket.to(roomId).emit(
                    "ice-candidate",
                    candidate
                );

            }
        );




        socket.on(
            "disconnect",
            () => {

                console.log(
                    "Socket disconnected:",
                    socket.id
                );

            }
        );

    }
);


    async function authenticateUser(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Authentication required."
        });
    }

    const token = authHeader.replace("Bearer ", "");

    const {
        data: { user },
        error
    } = await supabase.auth.getUser(token);

    if (error || !user) {
        return res.status(401).json({
            message: "Invalid or expired session."
        });
    }

    req.user = user;

    next();
}

    // =========================================
    // TEST ROUTE
    // =========================================

    app.get("/", (req, res) => {

        res.json({
            message:
                "Intervia backend is running!"
        });

    });

    // =========================================
    // CREATE INTERVIEW
    // =========================================

    app.post(
    "/api/interviews",
    authenticateUser,
        async (req, res) => {

   const {
    type,
    candidateName,
    candidateEmail,
    date,
    time,
    duration
} = req.body;
const interviewerId =
    req.user.id;

            if (
                !type ||
                !candidateName ||
                !candidateEmail ||
                !date ||
                !time ||
                !duration
            ) {

                return res.status(400).json({
                    message:
                        "All fields are required."
                });

            }

            const interviewId =
                "INT-" +
                Math.random()
                    .toString(36)
                    .substring(2, 8)
                    .toUpperCase();
            const joinToken =
    crypto
        .randomBytes(32)
        .toString("hex");

            const interview = {

                id: interviewId,

                type,

                candidateName,

                candidateEmail,

                date,

                time,

                duration: Number(duration),

                status:
                    "Scheduled",

                createdAt:
                    Date.now()

            };

          const {
    error
} = await supabase
    .from("interviews")
   .insert({
    id: interviewId,
    interviewer_id: req.user.id,
    candidate_name: candidateName,
    candidate_email: candidateEmail,
    type: type,
    date: date,
    time: time,
    duration: Number(duration),
    status: "Scheduled",
    join_token: joinToken
})

            if (error) {

                console.error(
                    "Supabase insert error:",
                    error
                );

                

                return res.status(500).json({
                    message:
                        "Failed to save interview to database."
                });

            }

            const joinLink = `https://intervia-frontend.onrender.com/join.html?token=${joinToken}`;

try {
    await resend.emails.send({
        from: "InterNex <onboarding@resend.dev>",
        to: candidateEmail,
        subject: "Interview Invitation - InterNex",
        html: `
            <h2>Interview Invitation</h2>

            <p>Hello ${candidateName},</p>

            <p>You have been invited to an interview on <strong>InterNex</strong>.</p>

            <p><strong>Interview Details:</strong></p>

            <ul>
                <li><strong>Interview Code:</strong> ${interviewId}</li>
                <li><strong>Interview Type:</strong> ${type}</li>
                <li><strong>Date:</strong> ${date}</li>
                <li><strong>Time:</strong> ${time}</li>
                <li><strong>Duration:</strong> ${duration} minutes</li>
            </ul>

            <p>
                <strong>Join Interview:</strong><br>
                <a href="${joinLink}">${joinLink}</a>
            </p>

            <p>Please use this link to join your interview.</p>

            <p>Regards,<br>
            <strong>InterNex Team</strong></p>
        `
    });

    console.log("Interview invitation email sent to:", candidateEmail);

} catch (emailError) {
    console.error("Email sending failed:", emailError);
}
res.status(201).json({
    message:
        "Interview created successfully!",

    interview,

    joinToken:
        joinToken
});

        }
    );

// =========================================
// GET COMPLETED INTERVIEWS FOR INTERVIEWER
// =========================================

app.get(
    "/api/interviews",
    authenticateUser,
    async (req, res) => {

        const {
            data,
            error
        } = await supabase
            .from("interviews")
            .select("*")
            .eq(
                "interviewer_id",
                req.user.id
            )
            .eq(
                "status",
                "Completed"
            )
            .order(
                "completed_at",
                {
                    ascending: false
                }
            );

        // =========================================
        // DATABASE ERROR
        // =========================================

        if (error) {

            console.error(
                "Supabase fetch error:",
                error
            );

            return res.status(500).json({
                message:
                    "Failed to load interviews."
            });
        }

        // =========================================
        // FORMAT INTERVIEWS
        // =========================================

        const interviews =
            data.map(item => ({

                id:
                    item.id,

                type:
                    item.type,

                candidateName:
                    item.candidate_name,

                candidateEmail:
                    item.candidate_email,

                date:
                    item.date,

                time:
                    item.time,

                duration:
                    item.duration,

                status:
                    item.status,

                createdAt:
                    new Date(
                        item.created_at
                    ).getTime(),

                completedAt:
                    item.completed_at
                        ? new Date(
                            item.completed_at
                        ).getTime()
                        : null,

                // =========================================
                // EVALUATION
                // =========================================

                communicationScore:
                    item.communication_score,

                codingScore:
                    item.coding_knowledge_score,

                problemSolvingScore:
                    item.problem_solving_score,

                evaluationNotes:
                    item.evaluation_notes

            }));

        // =========================================
        // SEND RESULT
        // =========================================

        res.json({
            interviews
        });

    }
);

// =========================================
// GET COMPLETED INTERVIEWS FOR CANDIDATE
// =========================================

app.get(
    "/api/candidate/interviews",
    authenticateUser,
    async (req, res) => {

   const {
    data: allInterviews,
    error
} = await supabase
    .from("interviews")
    .select("*")
    
    .order(
        "completed_at",
        {
            ascending: false
        }
    );

if (error) {

    console.error(
        "Candidate interview fetch error:",
        error
    );

    return res.status(500).json({
        message:
            "Failed to load candidate interviews."
    });
}


/* =========================================
   MATCH CURRENT CANDIDATE EMAIL
========================================= */

const currentCandidateEmail =
    String(req.user.email || "")
        .trim()
        .toLowerCase();

console.log(
    "Candidate dashboard email:",
    currentCandidateEmail
);


const data =
    (allInterviews || []).filter(
        function (interview) {

            return (
                String(
                    interview.candidate_email || ""
                )
                    .trim()
                    .toLowerCase()
                === currentCandidateEmail
            );

        }
    );


console.log(
    "Completed interviews for candidate:",
    data.length
);

        // =========================================
        // DATABASE ERROR
        // =========================================

        if (error) {

            console.error(
                "Candidate interview fetch error:",
                error
            );

            return res.status(500).json({
                message:
                    "Failed to load candidate interviews."
            });
        }

        // =========================================
        // FORMAT INTERVIEWS
        // =========================================

        const interviews =
            data.map(item => ({

                id:
                    item.id,

                type:
                    item.type,

                candidateName:
                    item.candidate_name,

                candidateEmail:
                    item.candidate_email,

                date:
                    item.date,

                time:
                    item.time,

                duration:
                    item.duration,

                status:
                    item.status,

                createdAt:
                    new Date(
                        item.created_at
                    ).getTime(),

                completedAt:
                    item.completed_at
                        ? new Date(
                            item.completed_at
                        ).getTime()
                        : null,

                // =========================================
                // EVALUATION
                // =========================================

                communicationScore:
                    item.communication_score,

                codingScore:
                    item.coding_knowledge_score,

                problemSolvingScore:
                    item.problem_solving_score,

                evaluationNotes:
                    item.evaluation_notes

            }));

        // =========================================
        // SEND RESULT
        // =========================================

        res.json({
            interviews
        });

    }
);

// =========================================
// JOIN INTERVIEW USING SECURE TOKEN
// =========================================

app.get(
    "/api/interviews/join/:token",
    async (req, res) => {

        const token =
            req.params.token;

        if (!token) {

            return res.status(400).json({
                message:
                    "Join token is required."
            });

        }


        // =========================================
        // ATOMICALLY CLAIM INTERVIEW
        // Scheduled → In Progress
        // =========================================

        const {
            data,
            error
        } = await supabase
            .from("interviews")
            .update({
                status: "In Progress"
            })
            .eq(
                "join_token",
                token
            )
            .eq(
                "status",
                "Scheduled"
            )
            .select()
            .maybeSingle();

            console.log(
    "JOIN RESULT:",
    data
);


        // =========================================
        // TOKEN INVALID OR ALREADY USED
        // =========================================

        if (error) {

            console.error(
                "Join interview error:",
                error
            );

            return res.status(500).json({
                message:
                    "Unable to join interview."
            });

        }


        if (!data) {

            return res.status(410).json({
                message:
                    "This interview link has already been used or the interview has ended."
            });

        }


        // =========================================
        // RETURN INTERVIEW
        // =========================================

        const interview = {

            id:
                data.id,

            type:
                data.type,

            candidateName:
                data.candidate_name,

            candidateEmail:
                data.candidate_email,

            date:
                data.date,

            time:
                data.time,

            duration:
                data.duration,

            status:
                data.status,

            createdAt:
                new Date(
                    data.created_at
                ).getTime(),

            completedAt:
                data.completed_at
                    ? new Date(
                        data.completed_at
                    ).getTime()
                    : null

        };


res.json({
    interview,
    joinToken: data.join_token
});
    }
);

// =========================================
// END INTERVIEW USING SECURE JOIN TOKEN
// =========================================

// =========================================
// END INTERVIEW + SAVE EVALUATION
// =========================================

app.post(
    "/api/interviews/end/:token",
    authenticateUser,
    async (req, res) => {

        const token =
            req.params.token;

        const {
            communicationScore,
            codingScore,
            problemSolvingScore,
            evaluationNotes
        } = req.body;

        if (!token) {
            return res.status(400).json({
                message:
                    "Join token is required."
            });
        }

        // =========================================
        // VALIDATE EVALUATION SCORES
        // =========================================

        const scores = [
            communicationScore,
            codingScore,
            problemSolvingScore
        ];

        for (const score of scores) {

            if (
                score === null ||
                score === undefined ||
                score === ""
            ) {
                continue;
            }

            const numberScore =
                Number(score);

            if (
                !Number.isInteger(numberScore) ||
                numberScore < 0 ||
                numberScore > 10
            ) {
                return res.status(400).json({
                    message:
                        "Evaluation scores must be between 0 and 10."
                });
            }
        }

        // =========================================
        // FIND INTERVIEW
        // =========================================

        const {
            data: interview,
            error: findError
        } = await supabase
            .from("interviews")
            .select("*")
            .eq(
                "join_token",
                token
            )
            .single();

        if (findError || !interview) {

            console.error(
                "Interview lookup error:",
                findError
            );

            return res.status(404).json({
                message:
                    "Interview not found."
            });
        }

        // =========================================
        // SECURITY
        // ONLY THE INTERVIEWER WHO CREATED
        // THIS INTERVIEW CAN END IT
        // =========================================

        if (
            interview.interviewer_id !==
            req.user.id
        ) {

            return res.status(403).json({
                message:
                    "You are not authorized to complete this interview."
            });
        }

        // =========================================
        // COMPLETE INTERVIEW
        // =========================================

        const {
            data,
            error
        } = await supabase
            .from("interviews")
            .update({
                status: "Completed",

                completed_at:
                    new Date().toISOString(),

                communication_score:
                    communicationScore === "" ||
                    communicationScore === undefined
                        ? null
                        : Number(communicationScore),

                coding_knowledge_score:
                    codingScore === "" ||
                    codingScore === undefined
                        ? null
                        : Number(codingScore),

                problem_solving_score:
                    problemSolvingScore === "" ||
                    problemSolvingScore === undefined
                        ? null
                        : Number(problemSolvingScore),

                evaluation_notes:
                    evaluationNotes || null
            })
            .eq(
                "id",
                interview.id
            )
            .eq(
                "interviewer_id",
                req.user.id
            )
            .eq(
                "status",
                "In Progress"
            )
            .select()
            .maybeSingle();

        // =========================================
        // DATABASE ERROR
        // =========================================

        if (error) {

            console.error(
                "End interview error:",
                error
            );

            return res.status(500).json({
                message:
                    "Failed to complete interview."
            });
        }

        // =========================================
        // ALREADY COMPLETED / NOT ACTIVE
        // =========================================

        if (!data) {

            return res.status(410).json({
                message:
                    "This interview has already ended or is not active."
            });
        }

        // =========================================
        // SUCCESS
        // =========================================

        res.json({
            message:
                "Interview completed successfully.",

            interview: {
                id:
                    data.id,

                status:
                    data.status,

                completedAt:
                    data.completed_at,

                communicationScore:
                    data.communication_score,

                codingScore:
                    data.coding_knowledge_score,

                problemSolvingScore:
                    data.problem_solving_score,

                evaluationNotes:
                    data.evaluation_notes
            }
        });

    }
);
// =========================================
// GET SINGLE INTERVIEW FOR CANDIDATE
// =========================================

app.get(
    "/api/interviews/:id",
    authenticateUser,
    async (req, res) => {

        const {
            data,
            error
        } = await supabase
            .from("interviews")
            .select("*")
            .eq(
                "id",
                req.params.id
            )
            .single();

        if (error || !data) {

            return res.status(404).json({
                message:
                    "Interview not found."
            });

        }

        // =========================================
        // SECURITY
        // ONLY THE SCHEDULED CANDIDATE CAN JOIN
        // =========================================

        const isCandidate =
    data.candidate_email.trim().toLowerCase() ===
    req.user.email.trim().toLowerCase();

const isInterviewer =
    data.interviewer_id === req.user.id;

if (!isCandidate && !isInterviewer) {
    return res.status(403).json({
        message:
            "You are not authorized for this interview."
    });
}
        const interview = {
            id: data.id,
        
        joinToken: data.join_token,

            type: data.type,

            candidateName:
                data.candidate_name,

            candidateEmail:
                data.candidate_email,

            date: data.date,

            time: data.time,

            duration:
                data.duration,

            status:
                data.status,

            createdAt:
                new Date(
                    data.created_at
                ).getTime(),

            completedAt:
                data.completed_at
                    ? new Date(
                        data.completed_at
                    ).getTime()
                    : null
        };

        res.json({
            interview,
            joinToken: data.join_token
        });

    }
);

    // =========================================
    // UPDATE INTERVIEW
    // =========================================

    app.patch(
    "/api/interviews/:id",
    authenticateUser,
    async (req, res) => {

            const {
                status
            } = req.body;

            if (!status) {

                return res.status(400).json({
                    message:
                        "Status is required."
                });

            }

            const updateData = {
                status: status
            };

            if (
                status ===
                "Completed"
            ) {

                updateData.completed_at =
                    new Date().toISOString();

            }

            const {
    data,
    error
} = await supabase
    .from("interviews")
    .update(updateData)
    .eq(
        "id",
        req.params.id
    )
    .eq(
        "interviewer_id",
        req.user.id
    )
    .select()
    .single();

            if (error) {

                console.error(
                    "Supabase update error:",
                    error
                );

                return res.status(500).json({
                    message:
                        "Failed to update interview."
                });

            }

            if (!data) {

                return res.status(404).json({
                    message:
                        "Interview not found."
                });

            }

            const interview = {

                id: data.id,

                type: data.type,

                candidateName:
                    data.candidate_name,

                candidateEmail:
                    data.candidate_email,

                date: data.date,

                time: data.time,

                duration:
                    data.duration,

                status:
                    data.status,

                createdAt:
                    new Date(
                        data.created_at
                    ).getTime(),

                completedAt:
                    data.completed_at
                        ? new Date(
                            data.completed_at
                        ).getTime()
                        : null

            };

            res.json({

                message:
                    "Interview updated successfully.",

                interview

            });

        }
    );

// =========================================
// RUN CODE - JAVASCRIPT / PYTHON / JAVA
// =========================================

app.post(
    "/api/run-code",
    (req, res) => {

        const {
            code,
            language
        } = req.body;


        // Check code
        if (
            typeof code !== "string" ||
            !code.trim()
        ) {

            return res.status(400).json({
                success: false,
                output: "Please enter some code."
            });

        }


        // Check language
        if (
            !["javascript", "python", "java"].includes(language)
        ) {

            return res.status(400).json({
                success: false,
                output: "Unsupported programming language."
            });

        }


        // Limit code size
        if (
            Buffer.byteLength(
                code,
                "utf8"
            ) > 50000
        ) {

            return res.status(400).json({
                success: false,
                output: "Code is too large."
            });

        }


        // Create temporary directory
        const tempDirectory =
            path.join(
                os.tmpdir(),
                "intervia-compiler"
            );


        if (
            !fs.existsSync(
                tempDirectory
            )
        ) {

            fs.mkdirSync(
                tempDirectory,
                {
                    recursive: true
                }
            );

        }


        // Create separate folder for this run
        const runDirectory =
            path.join(
                tempDirectory,
                crypto.randomUUID()
            );


        fs.mkdirSync(
            runDirectory,
            {
                recursive: true
            }
        );


        // Choose filename based on language
        let fileName;

        if (language === "javascript") {

            fileName = "code.js";

        }

        else if (language === "python") {

            fileName = "code.py";

        }

        else if (language === "java") {

            fileName = "Main.java";

        }


        const filePath =
            path.join(
                runDirectory,
                fileName
            );


        try {

            // Save code
            fs.writeFileSync(
                filePath,
                code,
                "utf8"
            );


            console.log(
                "Running",
                language,
                "code..."
            );


            // =========================================
            // JAVASCRIPT
            // =========================================

            if (language === "javascript") {

                execFile(
                    process.execPath,
                    [filePath],
                    {
                        timeout: 5000,
                        maxBuffer: 1024 * 1024,
                        windowsHide: true
                    },

                    (
                        error,
                        stdout,
                        stderr
                    ) => {

                        finishExecution(
                            res,
                            runDirectory,
                            error,
                            stdout,
                            stderr,
                            language
                        );

                    }
                );

            }


            // =========================================
            // PYTHON
            // =========================================

            else if (language === "python") {

                execFile(
                    "python",
                    [filePath],
                    {
                        timeout: 5000,
                        maxBuffer: 1024 * 1024,
                        windowsHide: true
                    },

                    (
                        error,
                        stdout,
                        stderr
                    ) => {

                        finishExecution(
                            res,
                            runDirectory,
                            error,
                            stdout,
                            stderr,
                            language
                        );

                    }
                );

            }


            // =========================================
            // JAVA
            // =========================================

            else if (language === "java") {

                // First compile Java
                execFile(
                    "javac",
                    [filePath],
                    {
                        timeout: 5000,
                        maxBuffer: 1024 * 1024,
                        windowsHide: true
                    },

                    (
                        compileError,
                        stdout,
                        stderr
                    ) => {

                        // Compilation failed
                        if (compileError) {

                            finishExecution(
                                res,
                                runDirectory,
                                compileError,
                                stdout,
                                stderr,
                                language
                            );

                            return;
                        }


                        // Compilation successful
                        console.log(
                            "Java compilation successful."
                        );


                        // Run compiled Java program
                        execFile(
                            "java",
                            [
                                "-cp",
                                runDirectory,
                                "Main"
                            ],
                            {
                                timeout: 5000,
                                maxBuffer: 1024 * 1024,
                                windowsHide: true
                            },

                            (
                                runError,
                                runStdout,
                                runStderr
                            ) => {

                                finishExecution(
                                    res,
                                    runDirectory,
                                    runError,
                                    runStdout,
                                    runStderr,
                                    language
                                );

                            }
                        );

                    }
                );

            }

        }

        catch (error) {

            try {

                fs.rmSync(
                    runDirectory,
                    {
                        recursive: true,
                        force: true
                    }
                );

            }

            catch (cleanupError) {

                console.error(
                    "Cleanup error:",
                    cleanupError.message
                );

            }


            return res.status(500).json({
                success: false,
                output: error.message
            });

        }

    }
);


// =========================================
// FINISH CODE EXECUTION
// =========================================

function finishExecution(
    res,
    runDirectory,
    error,
    stdout,
    stderr,
    language
) {

    // Remove temporary files
    try {

        fs.rmSync(
            runDirectory,
            {
                recursive: true,
                force: true
            }
        );

    }

    catch (cleanupError) {

        console.error(
            "Could not delete temporary files:",
            cleanupError.message
        );

    }


    // Execution error
    if (error) {

        if (error.killed) {

            return res.json({
                success: false,
                output:
                    "Execution timed out. Check your code for an infinite loop."
            });

        }


        const errorOutput =
            stderr ||
            stdout ||
            error.message ||
            "Code execution failed.";


        return res.json({
            success: false,
            output: errorOutput.trim()
        });

    }


    // Successful execution
    console.log(
        language,
        "code executed successfully."
    );


    return res.json({
        success: true,
        output:
            stdout ||
            stderr ||
            "Code executed successfully with no output."
    });

}

    // =========================================
    // START SERVER
    // =========================================

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Intervia backend running on port ${PORT}`);
});