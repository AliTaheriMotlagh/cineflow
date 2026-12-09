Feature: Persian calendar
  As a filmmaker in Iran
  I want dates shown in the Solar Hijri calendar
  So that schedules match the calendar my crew uses

  Scenario Outline: Gregorian and Jalali dates match
    Given the Gregorian date "<iso>"
    Then the Jalali date is <jy>/<jm>/<jd>
    And converting back gives "<iso>"

    Examples:
      | iso        | jy   | jm | jd |
      | 2026-03-21 | 1405 | 1  | 1  |
      | 2026-12-08 | 1405 | 9  | 17 |
