Feature: Bilingual screenplay breakdown
  As an assistant director
  I want scenes, characters and locations extracted from my script
  So that I can budget and schedule without retyping

  Scenario: Break down a script with English and Persian scenes
    Given a screenplay with these lines
      """
      INT. KITCHEN - DAY

      SARA
      Tea?

      داخلی - حیاط - شب

      @مادر
      بیا تو.
      """
    When I run the breakdown
    Then there are 2 scenes
    And scene 2 is an "INT" scene at night
    And the characters are "SARA" and "مادر"
