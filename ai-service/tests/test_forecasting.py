from datetime import date, timedelta
import unittest
from app.forecasting import forecast

class ForecastTests(unittest.TestCase):
    def test_sparse(self):
        self.assertEqual(forecast([0]*90,date(2026,1,1),7)["status"], "INSUFFICIENT_DATA")
        self.assertEqual(forecast([3]*20,date(2026,1,1),7)["status"], "INSUFFICIENT_DATA")
    def test_constant(self):
        r=forecast([10]*90,date(2026,1,1),14)
        self.assertEqual(r["status"],"READY")
        self.assertEqual(len(r["forecast"]),14)
        self.assertTrue(all(x["demand"]==10 for x in r["forecast"]))
        self.assertEqual(r["evaluation"]["randomForest"]["mae"],0)
        self.assertEqual(r["forecast"][0]["date"],(date(2026,1,1)+timedelta(days=90)).isoformat())
    def test_seasonality(self):
        y=[8+(i%7)*2+(i//30) for i in range(120)]
        r=forecast(y,date(2026,1,1),30)
        self.assertTrue(all(x["demand"]>=0 for x in r["forecast"]))
        self.assertEqual(r["evaluation"]["trainingDays"]+r["evaluation"]["testDays"],120)
        self.assertGreaterEqual(r["evaluation"]["movingAverage"]["rmse"],0)
        self.assertEqual(r,forecast(y,date(2026,1,1),30))

if __name__ == '__main__': unittest.main()
