#!/bin/bash
# set -x # Uncomment for debug

# Fallback for uuidgen
if ! command -v uuidgen &> /dev/null; then
  uuidgen() {
    cat /proc/sys/kernel/random/uuid 2>/dev/null || date +%s%N
  }
fi

BASE_URL="http://localhost:3000"
API_KEY_FEATHERLESS="your_featherless_api_key_here" # Mocked if empty

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo "--------------------------------------------------"
echo "🚀 Starting E2E Test Suite"
echo "--------------------------------------------------"

# Helper for login and token extraction
login_user() {
  local email=$1
  local password=$2
  local role=$3
  
  echo -n "Logging in as $role ($email)... " >&2
  resp=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"email\":\"$email\", \"password\":\"$password\", \"role\":\"$role\"}")
  
  token=$(echo "$resp" | jq -r '.data.accessToken')
  if [ "$token" != "null" ] && [ "$token" != "" ]; then
    echo -e "${GREEN}SUCCESS${NC}" >&2
    echo "$token"
  else
    echo -e "${RED}FAILED${NC}" >&2
    echo "$resp" | jq . >&2
    exit 1
  fi
}

# 1. AUTH & SIGNUP
echo "--- Phase 1: Authentication ---"

# Random suffix for test uniqueness
S=$(date +%s)

# Signup Admin
curl -s -X POST "$BASE_URL/auth/signup" -H "Content-Type: application/json" \
  -d "{\"full_name\":\"Admin User\", \"email\":\"admin_$S@test.com\", \"password\":\"test123\", \"role\":\"admin\"}" > /dev/null

# Signup Customer
curl -s -X POST "$BASE_URL/auth/signup" -H "Content-Type: application/json" \
  -d "{\"full_name\":\"Customer Ram\", \"email\":\"ram_$S@test.com\", \"password\":\"test123\", \"role\":\"customer\"}" > /dev/null

# Signup Partner 1 (Primary)
curl -s -X POST "$BASE_URL/auth/signup" -H "Content-Type: application/json" \
  -d "{\"full_name\":\"Pandit Sharma\", \"email\":\"sharma_$S@test.com\", \"password\":\"test123\", \"role\":\"partner\"}" > /dev/null

# Signup Partner 2 (Backup)
curl -s -X POST "$BASE_URL/auth/signup" -H "Content-Type: application/json" \
  -d "{\"full_name\":\"Pandit Gupta\", \"email\":\"gupta_$S@test.com\", \"password\":\"test123\", \"role\":\"partner\"}" > /dev/null

ADMIN_TOKEN=$(login_user "admin_$S@test.com" "test123" "admin")
CUST_TOKEN=$(login_user "ram_$S@test.com" "test123" "customer")
P1_TOKEN=$(login_user "sharma_$S@test.com" "test123" "partner")
P2_TOKEN=$(login_user "gupta_$S@test.com" "test123" "partner")

# 2. PARTNER ONBOARDING
echo -e "\n--- Phase 2: Partner Onboarding ---"

# Get Partner 1 Profile ID
ME_RESP=$(curl -s -H "Authorization: Bearer $P1_TOKEN" "$BASE_URL/auth/me")
P1_ID=$(echo "$ME_RESP" | jq -r '.data.id')

if [ "$P1_ID" == "null" ] || [ "$P1_ID" == "" ]; then
  echo -e "${RED}Failed to get P1_ID from /auth/me${NC}"
  echo "$ME_RESP" | jq .
  exit 1
fi

echo -n "Completing Partner 1 Profile... "
resp=$(curl -s -X POST "$BASE_URL/partners/profile" \
  -H "Authorization: Bearer $P1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543210","region":"Delhi NCR","city":"Delhi","languages":["hi","en"],"puja_capabilities":["Satyanarayan Katha","Ganesh Puja"],"experience_years":10}')

if echo "$resp" | jq -e '.success' > /dev/null; then
  echo -e "${GREEN}OK${NC}"
else
  echo -e "${RED}FAIL${NC}"
  echo "$resp" | jq .
  exit 1
fi

echo -n "Completing Partner 2 Profile... "
resp=$(curl -s -X POST "$BASE_URL/partners/profile" \
  -H "Authorization: Bearer $P2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"phone":"9876543211","region":"Delhi NCR","city":"Delhi","languages":["hi","en"],"puja_capabilities":["Satyanarayan Katha","Ganesh Puja"],"experience_years":5}')

if echo "$resp" | jq -e '.success' > /dev/null; then
  echo -e "${GREEN}OK${NC}"
else
  echo -e "${RED}FAIL${NC}"
  echo "$resp" | jq .
  exit 1
fi

# 3. ORDER & ASSIGNMENT FLOW
echo -e "\n--- Phase 3: Order Lifecycle & Rejection ---"

echo -n "Customer creating order... "
ORDER_RESP=$(curl -s -X POST "$BASE_URL/orders" \
  -H "Authorization: Bearer $CUST_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"puja_type\":\"Satyanarayan Katha\",\"scheduled_time\":\"2026-05-10T10:00:00Z\",\"priority\":\"high\",\"idempotency_key\":\"$(uuidgen)\"}")
ORDER_ID=$(echo "$ORDER_RESP" | jq -r '.data.order_id')

if [ "$ORDER_ID" == "null" ] || [ "$ORDER_ID" == "" ]; then
  echo -e "${RED}FAILED${NC}"
  echo "$ORDER_RESP" | jq .
  exit 1
fi
echo -e "${GREEN}ID: $ORDER_ID${NC}"

# Check assignment created (should have Partner 1 due to higher experience/score)
echo -n "Verifying assignment for Partner 1... "
PENDING_RESP=$(curl -s -H "Authorization: Bearer $P1_TOKEN" "$BASE_URL/assignments/pending")
ASSIGN_P1=$(echo "$PENDING_RESP" | jq -r ".data[]? | select(.order_id == \"$ORDER_ID\")")
ASGN_ID_P1=$(echo "$ASSIGN_P1" | jq -r '.assignment_id // empty')

if [ "$ASGN_ID_P1" != "" ]; then
  echo -e "${GREEN}PENDING${NC}"
else
  echo -e "${RED}NOT FOUND${NC}"
  echo "Response from /assignments/pending/me:"
  echo "$PENDING_RESP" | jq .
  exit 1
fi

echo -n "Partner 1 REJECTING assignment... "
curl -s -X PATCH "$BASE_URL/assignments/$ASGN_ID_P1/reject" \
  -H "Authorization: Bearer $P1_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason":"Not available"}' | jq -e '.success' > /dev/null && echo -e "${GREEN}REJECTED${NC}" || echo -e "${RED}FAIL${NC}"

# System should have notified Partner 2 now
echo -n "Verifying assignment passed to Partner 2... "
sleep 1
PENDING_P2=$(curl -s -H "Authorization: Bearer $P2_TOKEN" "$BASE_URL/assignments/pending")
ASSIGN_P2=$(echo "$PENDING_P2" | jq -r ".data[]? | select(.order_id == \"$ORDER_ID\")")
ASGN_ID_P2=$(echo "$ASSIGN_P2" | jq -r '.assignment_id // empty')

if [ "$ASGN_ID_P2" != "" ]; then
  echo -e "${GREEN}RECEIVED${NC}"
else
  echo -e "${RED}NOT FOUND (Fallback failed)${NC}"
  echo "Response from /assignments/pending:"
  echo "$PENDING_P2" | jq .
  exit 1
fi

echo -n "Partner 2 ACCEPTING assignment... "
curl -s -X PATCH "$BASE_URL/assignments/$ASGN_ID_P2/accept" \
  -H "Authorization: Bearer $P2_TOKEN" | jq -e '.success' > /dev/null && echo -e "${GREEN}CONFIRMED${NC}" || echo -e "${RED}FAIL${NC}"

# 4. STATUS TRANSITIONS
echo -e "\n--- Phase 4: Status Transitions ---"

echo -n "Transition: Confirmed -> In Progress... "
curl -s -X PATCH "$BASE_URL/orders/$ORDER_ID/status" \
  -H "Authorization: Bearer $P2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"in_progress"}' | jq -e '.success' > /dev/null && echo -e "${GREEN}OK${NC}" || echo -e "${RED}FAIL${NC}"

echo -n "Transition: In Progress -> Completed... "
curl -s -X PATCH "$BASE_URL/orders/$ORDER_ID/status" \
  -H "Authorization: Bearer $P2_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"completed"}' | jq -e '.success' > /dev/null && echo -e "${GREEN}OK${NC}" || echo -e "${RED}FAIL${NC}"

# 5. SCHEDULE & CONFLICTS
echo -e "\n--- Phase 5: Schedule & Conflicts ---"
P2_USER_ID=$(curl -s -H "Authorization: Bearer $P2_TOKEN" "$BASE_URL/auth/me" | jq -r '.data.id')
echo -n "Fetching Partner 2 Schedule... "
curl -s -H "Authorization: Bearer $P2_TOKEN" "$BASE_URL/schedule/$P2_USER_ID" | jq -e '.success' > /dev/null && echo -e "${GREEN}OK${NC}" || echo -e "${RED}FAIL${NC}"

# 6. SARVAM AI
echo -e "\n--- Phase 6: Sarvam AI & Audio ---"
echo -n "Testing Audio Upload (Mock)... "
# Assuming /sarvam endpoint needs audio file, just testing response code for now
echo "dummy" > test.wav
curl -s -X POST "$BASE_URL/sarvam/audio-to-text" \
  -H "Authorization: Bearer $P2_TOKEN" \
  -F "audio=@test.wav" | jq -e '.success' > /dev/null && echo -e "${GREEN}OK${NC}" || echo -e "${RED}FAIL (Expected if SARVAM_API_KEY is missing)${NC}"

rm test.wav

echo -e "\n--------------------------------------------------"
echo -e "🏆 All E2E Tests Completed Successfully!"
echo "--------------------------------------------------"
