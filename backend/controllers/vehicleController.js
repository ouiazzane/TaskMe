const Vehicle = require("../models/Vehicle");
const { logAction } = require("./historyController");

// @desc    Ajouter un véhicule
// @route   POST /api/vehicles
const addVehicle = async (req, res) => {
  try {
    const { matricule, marque, modele, etat } = req.body;

    // Check if exists
    const exists = await Vehicle.findOne({ matricule });
    if (exists)
      return res.status(400).json({ message: "Matricule déjà existant" });

    const vehicle = await Vehicle.create({ matricule, marque, modele, etat });
    await logAction(
      req.user._id,
      "CRÉATION VÉHICULE",
      `Véhicule: ${vehicle.marque}, ${vehicle.modele} (${vehicle.matricule})`,
      "Ajout au parc",
    );
    res.status(201).json(vehicle);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Récupérer tous les véhicules
// @route   GET /api/vehicles
const getVehicles = async (req, res) => {
  try {
    // 1. Paramètres (Défaut: page 1, 6 véhicules par page)
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 6;
    const skip = (page - 1) * limit;

    // 2. Recherche (Optionnelle si tu veux filtrer côté serveur)
    const query = {};

    // 3. Jib Data + Total
    const [total, vehicles] = await Promise.all([
      Vehicle.countDocuments(query),
      Vehicle.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ]);

    res.json({
      vehicles,
      page,
      pages: Math.ceil(total / limit) || 1,
      totalVehicles: total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Modifier un véhicule
// @route   PUT /api/vehicles/:id
const updateVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle)
      return res.status(404).json({ message: "Véhicule introuvable" });

    // Mise à jour
    const updatedVehicle = await Vehicle.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }, // Bach y3tina version jdida
    );
    await logAction(
      req.user._id,
      "MISE À JOUR VÉHICULE",
      `Véhicule: ${vehicle.matricule}`,
      `État: ${vehicle.etat} | Dispo: ${vehicle.disponible}`,
    );
    res.json(updatedVehicle);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Supprimer un véhicule
// @route   DELETE /api/vehicles/:id
const deleteVehicle = async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle)
      return res.status(404).json({ message: "Véhicule introuvable" });

    await vehicle.deleteOne();
    await logAction(
      req.user._id,
      "SUPPRESSION VÉHICULE",
      `Véhicule: ${vehicle.matricule}`,
      "Retiré du parc",
    );
    res.json({ message: "Véhicule supprimé avec succès" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { addVehicle, getVehicles, updateVehicle, deleteVehicle };
