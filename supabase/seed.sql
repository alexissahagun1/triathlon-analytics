-- Seed: Team Tiburones
insert into teams (id, name) values
  ('00000000-0000-0000-0000-000000000001', 'Tiburones');

-- Seed: Athlete Muru
insert into athletes (id, team_id, name, email, weight_kg, ftp, cp, w_prime, max_hr, lthr, resting_hr, vo2max, is_coach) values
  ('00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001', 'Muru', 'muru@tibuai.dev', 67.5, 280, 275, 22000, 185, 168, 42, 62.5, false);

-- Seed: Coach
insert into athletes (id, team_id, name, email, weight_kg, is_coach) values
  ('00000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000001', 'Coach Alexis', 'coach@tibuai.dev', 70, true);
