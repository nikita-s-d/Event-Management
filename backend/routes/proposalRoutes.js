const express = require('express');
const router = express.Router();
const { 
  createProposal, 
  getProposals, 
  getProposalsByEvent, 
  getProposalById, 
  updateProposal, 
  sendProposalToClient, 
  clientProposalAction, 
  deleteProposal 
} = require('../controllers/proposalController');
const { verifyToken, checkRole } = require('../middleware/auth');

router.post('/', verifyToken, checkRole(['Admin', 'Event Manager']), createProposal);
router.get('/', verifyToken, getProposals);
router.get('/event/:eventId', verifyToken, getProposalsByEvent);
router.get('/:id', verifyToken, getProposalById);
router.put('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), updateProposal);
router.patch('/:id/send', verifyToken, checkRole(['Admin', 'Event Manager']), sendProposalToClient);
router.patch('/:id/client-action', verifyToken, checkRole(['Client']), clientProposalAction);
router.delete('/:id', verifyToken, checkRole(['Admin', 'Event Manager']), deleteProposal);

module.exports = router;
