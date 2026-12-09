Feature: Sauce Demo Authentication

  Scenario: EAT_SAUCE_DEMO_AUTHENTICATION_TC_01 - Successful login with valid credentials
    Given I am on the login page
    When I enter valid credentials
    And I click the login button
    Then I should be logged in successfully

    Scenario: EAT_SAUCE_DEMO_AUTHENTICATION_TC_08 - Login with empty password
    Given the user is on the Sauce Demo login page "https://www.saucedemo.com/"
    When the user enters username "standard_user"
    And the user clicks the login button
    Then the user should see an error message "Epic sadface: Password is required"
    And the user should remain on the login page
