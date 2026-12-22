import unittest
import torch
import numpy as np
from model import TemporalCreditScorer
from utils import pd_to_credit_score, compute_simple_attributions

class TestPyTorchMLModel(unittest.TestCase):
    def setUp(self):
        self.model = TemporalCreditScorer(input_features=5)
        self.model.eval()

    def test_model_forward_shape_and_range(self):
        # Batch size 2, 5 features, 30 sequence timesteps
        dummy_input = torch.randn(2, 5, 30)
        with torch.no_grad():
            output = self.model(dummy_input)
        
        self.assertEqual(output.shape, (2, 1))
        pd_val = output[0].item()
        self.assertTrue(0.0 <= pd_val <= 1.0, f"PD score {pd_val} out of bounds [0, 1]")

    def test_pd_to_credit_score_mapping(self):
        score_low_pd, band_low_pd = pd_to_credit_score(0.05)
        self.assertTrue(750 <= score_low_pd <= 900)
        self.assertIn(band_low_pd, ['A', 'B'])

        score_high_pd, band_high_pd = pd_to_credit_score(0.85)
        self.assertTrue(300 <= score_high_pd <= 600)
        self.assertIn(band_high_pd, ['D', 'E'])

    def test_feature_attributions(self):
        dummy_input = torch.abs(torch.randn(1, 5, 30))
        attributions = compute_simple_attributions(dummy_input)
        self.assertEqual(len(attributions), 5)
        self.assertIn('Income', attributions)
        self.assertIn('Expense', attributions)

if __name__ == '__main__':
    unittest.main()
