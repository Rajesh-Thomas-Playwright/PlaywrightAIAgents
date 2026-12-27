# TTACart checkout end-to-end test plan

## Scope

Verify login, adding the first listed product to the cart, checkout information validation, order review, and successful order completion on [TTACart](https://app.thetestingacademy.com/playwright/ttacart/).

## Preconditions and test data

- The TTACart practice site is reachable.
- The valid username and password are read from the workspace `.env` file (`USERNAME` and `PASSWORD`).
- Use `locked_out_user` with the valid password to verify locked-account handling.
- Invalid-login data: `unknown_user` with the valid password and the valid username with `wrong_password`.
- Dummy checkout details: first name `Alex`, last name `Tester`, postal code `12345`.
- Each test uses its own Playwright `page` fixture and browser context; tests do not share login or cart state.
- Use the app's `data-test` selectors for stable element targeting.

## Positive scenarios

| ID | Scenario | Steps | Expected result |
| --- | --- | --- | --- |
| P-01 | Login page title | Open the TTACart URL. | Page title is `TTACart - Login`. |
| P-02 | Complete an order with the first product | Log in using `.env` credentials; add the first displayed product; open the cart and select Checkout; enter all three dummy details; select Continue; verify the order review; select Finish. | The review contains the same product that was added. The app reaches checkout completion and displays `Thank you for your order!` and the dispatched confirmation. |

## Negative scenarios

| ID | Scenario | Steps | Expected result |
| --- | --- | --- | --- |
| N-01 | Blank login credentials | Submit the login form without entering a username or password. | Browser required-field validation prevents submission; the username field receives focus and the user remains on the login page. |
| N-02 | Unknown username | Submit `unknown_user` with the valid password. | Login is rejected with `Epic sadface: Username and password do not match any user in this service`; remain on the login page. |
| N-03 | Incorrect password | Submit the valid username with `wrong_password`. | Login is rejected with `Epic sadface: Username and password do not match any user in this service`; remain on the login page. |
| N-04 | Locked account | Submit `locked_out_user` with the valid password. | Login is rejected with `Epic sadface: Sorry, this user has been locked out.`; remain on the login page. |
| N-05 | Missing first name | Log in, add the first product, open Checkout, leave First Name blank, and fill the other checkout fields. Select Continue. | Show `Error: First Name is required`; remain on the checkout information step. |
| N-06 | Missing last name | Log in, add the first product, open Checkout, leave Last Name blank, and fill the other checkout fields. Select Continue. | Show `Error: Last Name is required`; remain on the checkout information step. |
| N-07 | Missing postal code | Log in, add the first product, open Checkout, leave Postal Code blank, and fill the other checkout fields. Select Continue. | Show `Error: Postal Code is required`; remain on the checkout information step. |

## Notes

- The site's completion page wording is `Thank you for your order!` followed by `Your order has been dispatched...`, rather than the paraphrased “Thanks, your order is finished.”
- The app checks that checkout fields are non-empty; it does not define a postal-code format rule, so this plan does not assert rejection of arbitrary non-empty postal codes.
- Page objects are in [`tests/pages/ttacart.pages.ts`](../tests/pages/ttacart.pages.ts), and the parallel-safe test cases are in [`tests/ttacart-checkout.spec.ts`](../tests/ttacart-checkout.spec.ts). The suite configures its cases to run in parallel, with separate browser contexts per test.
