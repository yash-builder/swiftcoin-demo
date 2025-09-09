// Route content map used by router.js
// Keys are normalized paths (leading slash, no hash). Values define the path to fetch and metadata.
const ROUTE_MAP = {
  '/dashboard': { path: '/index.html', title: 'Dashboard', parent: null },
  '/swiftbot/demo': { path: '/swiftbot/demoaccount.html', title: 'Demo Account', parent: 'swiftbot' },
  '/swiftbot/dashboard': { path: '/swiftbot/demoaccount.html', title: 'SwiftBot Dashboard', parent: 'swiftbot' },
  '/swiftbot/portfolio': { path: '/swiftbot/demoaccount.html', title: 'Portfolio', parent: 'swiftbot' },
  '/swiftbot/performance': { path: '/swiftbot/demoaccount.html', title: 'Performance', parent: 'swiftbot' },
  '/swiftbot/historical': { path: '/swiftbot/demoaccount.html', title: 'Historical', parent: 'swiftbot' },
  '/swiftbot/apimanagement': { path: '/swiftbot/demoaccount.html', title: 'API Management', parent: 'swiftbot' },

  '/wallet/swiftwallet': { path: '/wallet/swiftwallet.html', title: 'SwiftWallet', parent: 'wallet' },
  '/wallet/swiftbot': { path: '/wallet/swiftbot.html', title: 'SwiftBot', parent: 'wallet' },
  '/wallet/swiftearn': { path: '/wallet/swiftearn.html', title: 'SwiftEarn', parent: 'wallet' },
  '/wallet/swiftinvest': { path: '/wallet/swiftinvest.html', title: 'SwiftInvest', parent: 'wallet' },
  '/wallet/swiftfuture': { path: '/wallet/swiftfuture.html', title: 'SwiftFuture', parent: 'wallet' },

  '/swiftpay/dynamic': { path: '/index.html', title: 'Dynamic Wallet', parent: 'swiftpay' },
  '/swiftpay/fixed': { path: '/index.html', title: 'Fixed Wallet', parent: 'swiftpay' },
  '/swiftpay/gas': { path: '/index.html', title: 'Gas Wallet', parent: 'swiftpay' },
  '/swiftpay/orders': { path: '/index.html', title: 'Order Listing', parent: 'swiftpay' },
  '/swiftpay/withdraw': { path: '/index.html', title: 'Withdraw API', parent: 'swiftpay' },
  '/swiftpay/bulk': { path: '/index.html', title: 'Bulk Withdrawal', parent: 'swiftpay' },
  '/swiftpay/report': { path: '/index.html', title: 'Report', parent: 'swiftpay' },
  '/swiftpay/apifunding': { path: '/index.html', title: 'API Funding', parent: 'swiftpay' },

  '/investment/swiftearn': { path: '/index.html', title: 'SwiftEarn', parent: 'investment-products' },
  '/investment/swiftinvest': { path: '/index.html', title: 'SwiftInvest', parent: 'investment-products' },
  '/investment/swiftfuture': { path: '/index.html', title: 'SwiftFuture', parent: 'investment-products' }
};
