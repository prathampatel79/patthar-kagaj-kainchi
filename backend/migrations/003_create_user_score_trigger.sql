CREATE OR REPLACE FUNCTION create_user_score()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO scores (user_id)
    VALUES (NEW.id);

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER user_score_creation
AFTER INSERT ON users
FOR EACH ROW
EXECUTE FUNCTION create_user_score();