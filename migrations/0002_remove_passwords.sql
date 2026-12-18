-- Beacon now signs people in with "Sign in with Arsela" (the Arsela App Hub) and has no passwords.
-- Remove the old password fields from the user list stored in the shared record.
UPDATE app_state
SET data = json_set(data, '$.users', (
      SELECT json_group_array(json(json_remove(u.value, '$.password')))
      FROM json_each(app_state.data, '$.users') AS u
    )),
    updated_at = datetime('now')
WHERE json_type(data, '$.users') = 'array';
