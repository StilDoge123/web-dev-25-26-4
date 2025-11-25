const express = require("express");
const router = express.Router();
const AppDataSource = require("../config/database");

// POST / - Create a new subject
router.post("/", async (req, res) => {
  try {
      const { name, code, credits } = req.body;

      if (!name || !code || !credits) {
      return res.status(400).json({
        error: "Name, code and credits are required",
      });
    }

    const subjectRepo = AppDataSource.getRepository("Subject");
    const subject = await subjectRepo.findOne({
      where: { code: code },
    });

    if (subject) {
      return res.status(409).json({ error: "Subject already exists" });
    }

    const newSubject = subjectRepo.create({
      name,
      code,
      credits,
    });
    const savedSubject = await subjectRepo.save(newSubject);
    const result = await subjectRepo.findOne({
      where: {code: savedSubject.code},
    })

    return res.status(201).json(result);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});

// GET / - Get all subjects
router.get("/", async (req, res) => {
  try {
    const subjectRepo = AppDataSource.getRepository("Subject");
    const subjects = await subjectRepo.find();
    return res.json(subjects);

  } catch (error) {
    return res.status(500).json({ error: error.message});
  }
});

// GET /:id - Get a subject by ID
router.get("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const subjectRepo = AppDataSource.getRepository("Subject");
    const subject = await subjectRepo.findOne({
      where: {id: id},
      relations:["students"],
    });
    if (!subject) {
      return res.status(404).json({ error: "Subject not found"});
    }

    res.json(subject);
  } catch (error) {
    return res.status(500).json({error: error.message});
  }
});

// PUT /:id - Update a subject
router.put("/:id", async (req, res) => {
  try {
    const {name, code, credits} = req.body;
    const id = parseInt(req.params.id);
    const subjectRepo = AppDataSource.getRepository("Subject");
    const subject = await subjectRepo.findOne({
      where: {id: id},
    });
    if (!subject) {
      return res.status(404).json({error: "Subject not found"});
    }
    if (name !== undefined) {
      subject.name = name;
    }
    if (code !== undefined) {
      subject.code = code;
    }
    if (credits !== undefined) {
      subject.credits = credits;
    }

    const updatedSubject = await subjectRepo.save(subject);
    return res.json(updatedSubject);
  } catch (error) {
    return res.status(500).json({error: error.message});
  }
});

// DELETE /:id - Delete a subject
router.delete("/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const subjectRepo = AppDataSource.getRepository("Subject");
    const subject = await subjectRepo.findOne({
      where: {id: id},
    });
    if (!subject) {
      return res.status(404).json({error: "Subject not found"});
    }
    await subjectRepo.remove(subject);
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({error: error.message});
  }
});

module.exports = router;

