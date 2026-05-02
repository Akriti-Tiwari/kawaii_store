# Auth Testing Playbook (Emergent OAuth + JWT)

## Setup test user via mongosh
```
mongosh --eval "
use('test_database');
var sessionToken = 'test_session_' + Date.now();
var userId = 'user_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'oauth.test@example.com',
  name: 'OAuth Test User',
  role: 'user',
  auth_provider: 'google',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('session_token=' + sessionToken);
print('user_id=' + userId);
"
```

## Test backend
```
curl -X GET "$REACT_APP_BACKEND_URL/api/auth/me" -H "Authorization: Bearer <token>"
```

## JWT login test
```
curl -X POST "$REACT_APP_BACKEND_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"akriti.at98@gmail.com","password":"Kawaii@Store2025"}'
```
