const { GoogleGenerativeAI } = require("@google/generative-ai");
const Contact = require("./models/Contact");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

const express = require("express");
const cors = require("cors");

require("dotenv").config();

const connectDB = require("./config/connectDB");

const app = express();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.use(cors());
app.use(express.json());

// CONNECT DATABASE
connectDB();

// SIGNUP ROUTE
app.post("/api/signup", async (req, res) => {
  try {
    const { fullName, email, password } = req.body;

    if (!fullName || !email || !password) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      fullName,
      email,
      password: hashedPassword
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: newUser._id,
        fullName: newUser.fullName,
        email: newUser.email
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
});

// LOGIN ROUTE
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "User not found"
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid password"
      });
    }

    res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email
      }
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
});

// CONTACT ROUTE
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({
        message: "All fields are required"
      });
    }

    const newContact = await Contact.create({
      name,
      email,
      subject,
      message
    });

    res.status(201).json({
      message: "Contact message saved",
      contact: newContact
    });

  } catch (error) {
    res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
});

// DASHBOARD ANALYTICS ROUTE
app.get("/api/dashboard-stats", async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalMessages = await Contact.countDocuments();

    const latestUser = await User.findOne().sort({ createdAt: -1 });
    const latestMessage = await Contact.findOne().sort({ createdAt: -1 });

    res.json({
      totalUsers,
      totalMessages,
      latestUser,
      latestMessage
    });

  } catch (error) {
    res.status(500).json({
      message: "Dashboard stats error",
      error: error.message
    });
  }
});

// GEMINI AI CHAT ROUTE
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({
        reply: "Please send a message."
      });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview"
    });

    const prompt = `
You are WebNest AI assistant.
Help users with:
- website building
- domains
- hosting
- pricing
- AI website builder
- contact support
- WebNest platform features

User message: ${message}
`;

    const result = await model.generateContent(prompt);

    const reply = result.response.text();

    res.json({
      reply: reply
    });

  } catch (error) {
    console.log("GEMINI ERROR:", error.message);

    res.status(500).json({
      reply: "AI error: " + error.message
    });
  }
});

// TEST ROUTE
app.get("/", (req, res) => {
  res.send("WebNest Backend Running 🚀");
});

// SERVER
const PORT = 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
