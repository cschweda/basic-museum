CONST TARGET = 42
DIM guess AS INTEGER
DIM count AS INTEGER
count = 0
DO
    INPUT "Guess 1 to 100: ", guess
    count = count + 1
    SELECT CASE guess
        CASE IS < TARGET
            PRINT "Too low"
        CASE IS > TARGET
            PRINT "Too high"
    END SELECT
LOOP UNTIL guess = TARGET
PRINT "Correct in"; count; "guesses"
