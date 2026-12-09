Feature: Choose an AI provider
  As a user who cannot pay for every service
  I want to use either Anthropic or OpenRouter
  So that I can pick free or available models

  Scenario: OpenRouter streams a reply
    Given OpenRouter is selected with a key and a free model
    When I ask the assistant a question
    Then the reply streams back from OpenRouter
    And the request was sent to the OpenRouter chat endpoint
