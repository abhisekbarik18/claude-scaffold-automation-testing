@smoke
Feature: Example site (reference scenario — delete once real features exist)

  Scenario: Home page shows its heading
    Given I open the application
    Then I should see the heading "Example Domain"

  Scenario Outline: Page title contains expected text
    Given I open the application
    Then the page title should contain "<text>"

    Examples:
      | text    |
      | Example |
      | Domain  |
