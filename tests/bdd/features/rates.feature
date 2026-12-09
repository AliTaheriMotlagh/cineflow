Feature: Live exchange rates from tgju.org
  As an Iranian producer
  I want today's market rates
  So that my Toman budget converts correctly to dollars and euros

  Scenario: Converting Rial prices into budget rates
    Given tgju.org quotes the dollar at 2,895,000 Rial and the euro at 3,183,700 Rial
    When the app refreshes exchange rates
    Then 1 US dollar equals 289,500 Toman
    And 1 euro equals about 318,370 Toman
    And the update is stamped with the Jalali date "1405/09/17"
