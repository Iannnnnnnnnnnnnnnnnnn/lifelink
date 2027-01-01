export default defineAppConfig({
  pages: [
    'pages/login/index',
    'pages/home/index',
    'pages/relationships/index',
    'pages/relationships/detail',
    'pages/daily/index',
    'pages/daily/create',
    'pages/todos/index',
    'pages/anniversaries/index',
    'pages/notifications/index',
    'pages/profile/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#efeff0',
    navigationBarTitleText: 'LifeLink',
    navigationBarTextStyle: 'black',
    backgroundColor: '#efeff0'
  },
  tabBar: {
    color: '#606167',
    selectedColor: '#26272b',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '首页'
      },
      {
        pagePath: 'pages/relationships/index',
        text: '空间'
      },
      {
        pagePath: 'pages/daily/index',
        text: '日常'
      },
      {
        pagePath: 'pages/anniversaries/index',
        text: '纪念日'
      },
      {
        pagePath: 'pages/profile/index',
        text: '我的'
      }
    ]
  }
});
