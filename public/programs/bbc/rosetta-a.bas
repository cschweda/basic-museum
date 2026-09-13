10 target% = 42
20 count% = 0
30 REPEAT
40   INPUT "Guess 1 to 100 ", guess%
50   count% = count% + 1
60   IF guess% < target% THEN PRINT "Too low"
70   IF guess% > target% THEN PRINT "Too high"
80 UNTIL guess% = target%
90 PRINT "Correct in "; count%; " guesses"
