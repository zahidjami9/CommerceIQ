import unittest
from app.main import rank_documents
class RecommendationTests(unittest.TestCase):
    def test_matching_product_ranked_first(self):
        scores=rank_documents('wireless mouse M001',['wireless mouse M001','keyboard','wireless speaker'])
        self.assertGreater(scores[0],scores[2]); self.assertEqual(scores[1],0.0)
    def test_empty_terms(self):
        self.assertEqual(rank_documents('!!!',['...']),[0.0])
