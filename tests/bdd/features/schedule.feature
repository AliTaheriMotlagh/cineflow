Feature: Shooting schedule
  As a 1st AD
  I want scenes grouped into shoot days automatically
  So that the shoot is efficient and respects local days off

  Scenario: Auto-schedule in Iran skips Fridays
    Given a project in "iran" whose script has 3 long scenes at different locations
    When I auto-schedule from Thursday "2026-12-10" with 5 pages per day
    Then there are 3 shoot days
    And no shoot day falls on a Friday
