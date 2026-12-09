Feature: Guided filmmaking pipeline
  As a first-time filmmaker
  I want the app to tell me the next step
  So that I always know what to do

  Scenario: Completing a step moves me to the next one
    Given a new project
    Then my next step is "Idea & concept"
    When I complete every checklist item of "idea"
    Then my next step is "Research & story world"
    And my overall progress is greater than 0
