const express = require("express");
const router = express.Router();
const AppDataSource = require("../config/database");

router.post("/", async (req, res) => {
  try {
    const { facultyNumber, firstName, middleName, lastName, universityId } = req.body;

    if (!facultyNumber || !firstName || !lastName || !universityId) {
      return res.status(400).json({
        error: "Faculty number, first name, last name, and university ID are required",
      });
    }

    const universityRepo = AppDataSource.getRepository("University");
    const university = await universityRepo.findOne({
      where: { id: parseInt(universityId) },
    });

    if (!university) {
      return res.status(404).json({ error: "University not found" });
    }

    const studentRepo = AppDataSource.getRepository("Student");
    const student = studentRepo.create({
      facultyNumber,
      firstName,
      middleName,
      lastName,
      university,
    });

    const savedStudent = await studentRepo.save(student);
    const result = await studentRepo.findOne({
      where: { id: savedStudent.id },
      relations: ["university"],
    });

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const students = await studentRepo.find({
      relations: ["university", "subjects"],
    });

    console.log('GET /students - Students with relations:', JSON.stringify(students, null, 2));
    res.json(students);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const student = await studentRepo.findOne({
      where: { id: parseInt(req.params.id) },
      relations: ["university", "subjects"],
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    res.json(student);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const { facultyNumber, firstName, middleName, lastName, universityId } = req.body;
    const studentRepo = AppDataSource.getRepository("Student");

    const student = await studentRepo.findOne({
      where: { id: parseInt(req.params.id) },
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    if (facultyNumber) student.facultyNumber = facultyNumber;
    if (firstName) student.firstName = firstName;
    if (middleName !== undefined) student.middleName = middleName;
    if (lastName) student.lastName = lastName;

    if (universityId) {
      const universityRepo = AppDataSource.getRepository("University");
      const university = await universityRepo.findOne({
        where: { id: parseInt(universityId) },
      });

      if (!university) {
        return res.status(404).json({ error: "University not found" });
      }

      student.university = university;
    }

    const updatedStudent = await studentRepo.save(student);
    const result = await studentRepo.findOne({
      where: { id: updatedStudent.id },
      relations: ["university"],
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const studentRepo = AppDataSource.getRepository("Student");
    const student = await studentRepo.findOne({
      where: { id: parseInt(req.params.id) },
      relations: ["subjects"],
    });

    if (!student) {
      return res.status(404).json({ error: "Student not found" });
    }

    // Clear many-to-many relations first to avoid FK issues in some DB setups
    if (student.subjects && student.subjects.length > 0) {
      student.subjects = [];
      await studentRepo.save(student);
    }

    await studentRepo.remove(student);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:studentId/subjects/:subjectId", async (req, res) => {
  try {
    const studentId = parseInt(req.params.studentId);
    const subjectId = parseInt(req.params.subjectId);

    const studentRepo = AppDataSource.getRepository("Student");
    const subjectRepo = AppDataSource.getRepository("Subject");
    const student = await studentRepo.findOne({
      where: { id: studentId },
      relations: ["subjects"],
    });
    const subject = await subjectRepo.findOne({
      where: { id: subjectId },
      relations: ["students"],
    });
    if (!student) {
      return res.status(404).json({error: "Student not found"});
    }
    if (!subject) {
      return res.status(404).json({error: "Subject not found"});
    }
    student.subjects = student.subjects || [];
    const alreadyEnrolled = student.subjects.some(s => s.id === subject.id);
    if (alreadyEnrolled) {
      return res.status(409).json({ error: "Student already enrolled in subject" });
    }

    student.subjects.push(subject);
    await studentRepo.save(student);

    const result = await studentRepo.findOne({
      where: { id: student.id },
      relations: ["subjects", "university"],
    });
    
    return res.status(200).json(result);
  }
  catch(error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:studentId/subjects/:subjectId", async (req, res) => { 
  try {
    const studentId = parseInt(req.params.studentId);
    const subjectId = parseInt(req.params.subjectId);
    
    const studentRepo = AppDataSource.getRepository("Student");
    const subjectRepo = AppDataSource.getRepository("Subject");

    const student = await studentRepo.findOne({
      where: { id: studentId },
      relations: ["subjects"],
    });
    const subject = await subjectRepo.findOne({
      where: { id: subjectId },
      relations: ["students"],
    });

    if (!student) {
      return res.status(404).json({error: "Student not found"});
    }
    if (!subject) {
      return res.status(404).json({error: "Subject not found"});
    }

    student.subjects = student.subjects || [];

    const notEnrolled = student.subjects.every(s => s.id !== subject.id);
    if (notEnrolled) {
      return res.status(409).json({ error: "Student not enrolled in subject" });
    }

    student.subjects = student.subjects.filter(s => s.id !== subject.id);
    await studentRepo.save(student);
    
    const result = await studentRepo.findOne({
      where: { id: student.id },
      relations: ["subjects", "university"],
    });
    
    return res.status(200).json(result);
  }
  catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:studentId/subjects", async (req, res) => {
  try{
    const studentId = parseInt(req.params.studentId);
    const studentRepo = AppDataSource.getRepository("Student");
    const student = await studentRepo.findOne({
      where: { id: studentId },
      relations: ["subjects"],
    });

    if (!student) {
      return res.status(404).json({error: "Student not found"});
    }

    return res.status(200).json(student.subjects);

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
});


module.exports = router;
