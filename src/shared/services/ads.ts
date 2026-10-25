let mobileAds: any = null;
let AdsConsent: any = null;
let BannerAd: any = null;
let BannerAdSize: any = null;
let TestIds: any = null;

try {
  const ads = require('react-native-google-mobile-ads');
  mobileAds = ads.default;
  AdsConsent = ads.AdsConsent;
  BannerAd = ads.BannerAd;
  BannerAdSize = ads.BannerAdSize;
  TestIds = ads.TestIds;
} catch (e) {}

export default mobileAds;
export { AdsConsent, BannerAd, BannerAdSize, TestIds };
