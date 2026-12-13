Feature: Sauce Demo Shopping Cart

  Scenario: EAT_SAUCE_DEMO_SHOPPING_CART_TC_12 - Accessing cart without authentication
    Given the user is on the sauce demo login page
    And the user is not logged in
    When the user attempts to access the cart page directly
    Then the user should be redirected to the login page
    And the user should see an appropriate error message
