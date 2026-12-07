import { type Request, type Response } from "express";
import * as UserService from "../services/userService.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { type AuthRequest } from "../middleware/authMiddleware.js";
import { OAuth2Client, type TokenPayload } from "google-auth-library";
import { type User } from "../models/hotel.types.js";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const createToken = (user: User) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: "1h" },
  );

export const register = async (req: Request, res: Response) => {
  const { email, password, name, surname, cellphone } = req.body;
  if (!email || !password || !name || !surname || !cellphone) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const existingUser = await UserService.findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({ message: "Email is already in use" });
    }
    const user = await UserService.createUser(
      email,
      password,
      "client",
      name,
      surname,
      cellphone,
    );
    return res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Register Error Details:", error);
    res.status(500).json({ message: "Error registering the user" });
  }
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const user = await UserService.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const payload = { id: user.id, email: user.email, role: user.role };
    const token = jwt.sign(payload, process.env.JWT_SECRET!, {
      expiresIn: "1h",
    });

    console.log(`User ${email} logged in successfully`);
    const { password: _pw, ...safeUser } = user;
    return res
      .status(200)
      .json({ message: "Login Successful", token, user: safeUser });
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({ message: "Error logging in" });
  }
};

export const googleLogin = async (req: Request, res: Response) => {
  const { credential } = req.body;
  if (!credential) {
    return res.status(400).json({ message: "Google credential is required" });
  }

  // 1. check the token really came from Google, for our app
  let payload: TokenPayload | undefined;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID!,
    });
    payload = ticket.getPayload();
  } catch (error) {
    return res.status(401).json({ message: "Invalid Google sign-in" });
  }

  if (!payload?.email || !payload.email_verified) {
    return res.status(401).json({ message: "Google email is not verified" });
  }

  // 2. find the user, or create a new client account
  try {
    let user = await UserService.findUserByEmail(payload.email);
    if (!user) {
      user = await UserService.createGoogleUser(
        payload.email,
        payload.given_name ?? payload.name ?? "Google",
        payload.family_name ?? "",
      );
    }

    return res
      .status(200)
      .json({ message: "Login Successful", token: createToken(user) });
  } catch (error) {
    console.error("Google Login Error:", error);
    return res.status(500).json({ message: "Error logging in with Google" });
  }
};

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const users = await UserService.findAllUsers();
    return res.status(200).json(users);
  } catch (error) {
    console.error("Login Error:", error);
    return res.status(500).json({ message: "Error retrieving users" });
  }
};

export const getUserById = async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id));
    if (req.user!.role !== "admin" && req.user!.id !== id) {
      return res.status(403).json({ message: "Access denied" });
    }

    const user = await UserService.findUserById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const { password: _pw, ...safeUser } = user;
    return res.status(200).json(safeUser);
  } catch (error) {
    res.status(500).json({ message: "Error retrieving user" });
  }
};

export const updateUserById = async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(String(req.params.id));
    if (req.user!.role !== "admin" && req.user!.id !== id) {
      return res.status(403).json({ message: "Access denied" });
    }
    if (req.user!.role !== "admin") {
      req.body.role = req.user!.role;
    }
    const updatedUser = await UserService.updateUser(id, req.body);

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: "Error updating user" });
  }
};

export const updateUserRole = async (req: Request, res: Response) => {
  try {
    const id = parseInt(String(req.params.id));
    const { role } = req.body;

    if (Number.isNaN(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }
    if (role !== "admin" && role !== "client") {
      return res
        .status(400)
        .json({ message: "Role must be 'admin' or 'client'" });
    }

    const updatedUser = await UserService.updateUserRole(id, role);
    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Update Role Error:", error);
    return res.status(500).json({ message: "Error updating user role" });
  }
};

export const deleteUserById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(String(req.params.id));
    const deletedUser = await UserService.deleteUser(id);
    if (!deletedUser) {
      return res.status(404).json({ message: "Application not found" });
    }

    return res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    return res.status(500).json({ message: "Error deleting the user" });
  }
};
