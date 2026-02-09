import sys
import json
import random
from datetime import datetime, timedelta
from urllib.request import Request, urlopen

BASE_URL = "http://localhost:8000"
USER_ID = sys.argv[1] if len(sys.argv) > 1 else ""

if not USER_ID:
    print("Usage: python seed_ml_data.py <USER_ID> [days]")
    sys.exit(1)

DAYS = int(sys.argv[2]) if len(sys.argv) > 2 else 21

vehicles = ["Car", "Bus", "Bike", "Train", "Walking"]
vehicle_factors = {"Car": 0.21, "Bus": 0.089, "Bike": 0.0, "Train": 0.041, "Walking": 0.0}

def post(path, payload):
    data = json.dumps(payload).encode("utf-8")
    req = Request(f"{BASE_URL}{path}", data=data, headers={"Content-Type": "application/json"})
    with urlopen(req) as resp:
        return resp.read().decode("utf-8")

start_date = datetime.now() - timedelta(days=DAYS)

for i in range(DAYS):
    day = start_date + timedelta(days=i)
    for _ in range(random.randint(1, 3)):
        vehicle = random.choice(vehicles)
        distance = round(random.uniform(2, 18), 2)
        co2 = round(distance * vehicle_factors[vehicle] + random.uniform(0, 0.6), 2)
        post("/api/trips", {
            "user_id": USER_ID,
            "date": day.isoformat(),
            "distance": distance,
            "co2": max(co2, 0),
            "vehicle": vehicle
        })

post("/api/bills", {
    "user_id": USER_ID,
    "date": datetime.now().isoformat(),
    "units": round(random.uniform(200, 400), 2)
})

print(f"Seeded {DAYS} days for {USER_ID}")
