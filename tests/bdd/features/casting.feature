Feature: Casting
  As a casting director
  I want performers ranked against a role and tracked through auditions
  So that I cast the best actor quickly

  Scenario: Rank performers and cast the best match
    Given a role "SARA" for a "female" aged 28 to 36
    And performers "Neda" aged 27 to 33 and "Reza" aged 50 to 60
    When I rank the performers for "SARA"
    Then "Neda" ranks first
    When I add "Neda" to auditions and advance her 4 times
    Then "Neda" is cast
