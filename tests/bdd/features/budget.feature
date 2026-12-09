Feature: Budget planning for independent filmmakers
  As a producer in any country
  I want a realistic starting budget in my own currency
  So that I can raise the right amount of money

  Scenario: Estimate a short film budget in Iran
    Given I plan a "short" film in "iran" with 4 shoot days and a "small" crew
    When I generate the budget estimate
    Then the budget currency is "IRT"
    And the budget includes a "Director of Photography" line
    And the grand total includes 10 percent contingency

  Scenario: Track spending against the plan
    Given a budget with a "Camera package" line of 5 days at 200 USD
    When I record actual spending of 1300 on that line
    Then the budget shows I am over budget by 300
