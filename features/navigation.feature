@navigation  @all
Feature: Navigation and User Interface
  As a user of Sauce Demo
  I want intuitive navigation and consistent UI elements
  So that I can easily use the application features

  @sanity @smoke @regression
  Scenario: EAT_SAUCE_DEMO_NAVIGATION_TC_01 - Main menu navigation
    Given the user is on the sauce demo login page
    When the user is logged in with username "standard_user" and password "secret_sauce"
    And the user clicks on the hamburger menu button
    Then the side navigation menu should open
    And the following menu items should be displayed:
      | Menu Item         |
      | All Items         |
      | About             |
      | Logout            |
      | Reset App State   |


  @wip
  Scenario: EAT_SAUCE_DEMO_SHOPPING_CART_TC_10 - Verify cart total calculation
    Given the user is on the sauce demo login page
    And the user is logged in with username "standard_user" and password "secret_sauce"
    And the user is on the products page
    And the user has added "Sauce Labs Backpack" for $29.99 to the cart
    And the user has added "Sauce Labs Bike Light" for $9.99 to the cart
    When the user views the cart
    And user clicks on checkout button
    Then the cart should show both items with correct individual prices
    And the checkout page should show the correct subtotal of $39.98
