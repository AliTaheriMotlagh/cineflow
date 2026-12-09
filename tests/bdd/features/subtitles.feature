Feature: Festival subtitles
  As an editor sending a Persian film abroad
  I want to export standard SRT subtitles
  So that festivals can screen the film

  Scenario: Export and re-import subtitles
    Given subtitles "Hello" from 1 to 3.25 seconds and "سلام" from 4 to 6 seconds
    When I export them as SRT
    Then the file starts with "1\n00:00:01,000 --> 00:00:03,250\nHello"
    And importing the file gives back 2 subtitles with the same text
