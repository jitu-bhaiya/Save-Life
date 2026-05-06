import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";

// In-memory store for contacts
interface Contact {
  id: string;
  name: string;
  mobile: string;
}

let contacts: Contact[] = [];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/contacts", (req, res) => {
    res.json(contacts);
  });

  app.post("/api/contacts", (req, res) => {
    const { name, mobile } = req.body;
    if (!name || !mobile) {
      return res.status(400).json({ error: "Name and mobile are required" });
    }
    const newContact: Contact = {
      id: crypto.randomUUID(),
      name,
      mobile,
    };
    contacts.push(newContact);
    res.status(201).json(newContact);
  });

  app.delete("/api/contacts/:id", (req, res) => {
    const { id } = req.params;
    contacts = contacts.filter((c) => c.id !== id);
    res.json({ success: true });
  });

  app.post("/api/contacts/bulk-delete", (req, res) => {
    const { ids } = req.body;
    if (!Array.isArray(ids)) {
      return res.status(400).json({ error: "ids must be an array" });
    }
    contacts = contacts.filter((c) => !ids.includes(c.id));
    res.json({ success: true });
  });

  app.put("/api/contacts/:id", (req, res) => {
    const { id } = req.params;
    const { name, mobile } = req.body;
    
    if (!name || !mobile) {
      return res.status(400).json({ error: "Name and mobile are required" });
    }

    const contactIndex = contacts.findIndex((c) => c.id === id);
    if (contactIndex === -1) {
      return res.status(404).json({ error: "Contact not found" });
    }

    contacts[contactIndex] = { ...contacts[contactIndex], name, mobile };
    res.json(contacts[contactIndex]);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
