const t=[{id:1,title:"Vue 3 组合式 API 完全指南",summary:"深入浅出讲解 Vue 3 Composition API 的核心概念和最佳实践，帮助你快速掌握现代 Vue 开发。",content:`# Vue 3 组合式 API 完全指南

## 什么是组合式 API？

组合式 API（Composition API）是 Vue 3 中引入的一套新的 API，它提供了一种更灵活的方式来组织组件逻辑。

## 核心概念

### setup 函数

\`\`\`javascript
import { ref, computed, onMounted } from 'vue'

export default {
  setup() {
    const count = ref(0)
    const doubleCount = computed(() => count.value * 2)
    
    onMounted(() => {
      console.log('组件已挂载')
    })
    
    return {
      count,
      doubleCount
    }
  }
}
\`\`\`

### 响应式基础

- \`ref()\`：创建响应式引用
- \`reactive()\`：创建响应式对象
- \`computed()\`：创建计算属性

## 最佳实践

1. 使用组合式函数（Composables）复用逻辑
2. 保持 setup 函数简洁
3. 合理使用 ref 和 reactive

## 总结

组合式 API 让代码更加模块化和可维护，是 Vue 3 的重要特性。`,author:"火星导师",category:"前端开发",tags:["Vue3","JavaScript","前端"],date:"2024-11-01",views:1234,likes:89,cover:"https://picsum.photos/seed/vue3/800/400"},{id:2,title:"Python 爬虫实战：从零到接单",summary:"手把手教你学习 Python 爬虫，掌握数据采集技能，开启接单赚钱之路。",content:`# Python 爬虫实战：从零到接单

## 爬虫基础

爬虫是自动化获取网页数据的程序。Python 提供了丰富的爬虫库。

## 必备工具

- requests：发送 HTTP 请求
- BeautifulSoup：解析 HTML
- Selenium：处理动态网页

\`\`\`python
import requests
from bs4 import BeautifulSoup

url = 'https://example.com'
response = requests.get(url)
soup = BeautifulSoup(response.text, 'html.parser')
\`\`\`

## 接单技巧

1. 明确需求和价格
2. 评估难度和时间
3. 注意法律合规性

## 常见项目

- 电商数据采集
- 新闻资讯爬取
- 社交媒体数据分析`,author:"火星导师",category:"Python",tags:["Python","爬虫","接单"],date:"2024-10-28",views:2156,likes:156,cover:"https://picsum.photos/seed/python/800/400"},{id:3,title:"如何在网上接到第一单？",summary:"分享程序员接单的实战经验，包括平台选择、报价技巧、项目交付等关键环节。",content:`# 如何在网上接到第一单？

## 选择合适的平台

- 猪八戒网
- CODING 码市
- 程序员客栈
- 自由职业者平台

## 提升接单率的技巧

### 1. 完善个人资料

展示你的技能、经验和作品集。

### 2. 合理报价

新手可以适当降低价格，积累信誉。

### 3. 快速响应

及时回复客户咨询。

## 项目交付要点

- 明确需求文档
- 定期沟通进度
- 提供完整的交付物
- 售后服务

## 避坑指南

1. 签订合同或协议
2. 分阶段付款
3. 保留工作记录`,author:"火星导师",category:"接单技巧",tags:["接单","自由职业","经验分享"],date:"2024-10-25",views:3421,likes:234,cover:"https://picsum.photos/seed/freelance/800/400"},{id:4,title:"Java 后端开发学习路线 2024",summary:"最新最全的 Java 后端开发学习路线图，从基础到进阶，助你成为全栈工程师。",content:`# Java 后端开发学习路线 2024

## 第一阶段：Java 基础

- Java 语法基础
- 面向对象编程
- 集合框架
- IO 流
- 多线程

## 第二阶段：数据库

- MySQL 基础
- SQL 优化
- Redis 缓存

## 第三阶段：框架学习

- Spring
- Spring Boot
- MyBatis

## 第四阶段：微服务

- Spring Cloud
- Dubbo
- 消息队列

## 项目实战

做几个完整的项目巩固所学知识。`,author:"火星导师",category:"Java",tags:["Java","后端","学习路线"],date:"2024-10-20",views:5678,likes:432,cover:"https://picsum.photos/seed/java/800/400"},{id:5,title:"AI 时代程序员的机遇与挑战",summary:"探讨 AI 技术对程序员职业的影响，以及如何在 AI 时代保持竞争力。",content:`# AI 时代程序员的机遇与挑战

## AI 带来的变化

- 代码自动生成
- 智能代码补全
- 自动化测试

## 程序员如何应对

### 提升核心竞争力

1. 系统架构能力
2. 业务理解能力
3. 问题解决能力

### 学习 AI 技术

- 机器学习基础
- 深度学习框架
- AI 应用开发

## 未来趋势

AI 是工具，不是替代品。掌握 AI 工具的程序员将更有竞争力。`,author:"火星导师",category:"创业成长",tags:["AI","职业发展","技术趋势"],date:"2024-10-15",views:4321,likes:321,cover:"https://picsum.photos/seed/ai/800/400"},{id:6,title:"React vs Vue：2024 该选择哪个？",summary:"对比分析 React 和 Vue 的优缺点，帮助你做出正确的技术选型。",content:`# React vs Vue：2024 该选择哪个？

## React 的优势

- 生态系统庞大
- 就业机会多
- 灵活性高

## Vue 的优势

- 学习曲线平缓
- 文档完善
- 开发效率高

## 如何选择

根据项目需求和团队情况选择合适的框架。

## 我的建议

两个都学！掌握多种技术栈让你更有竞争力。`,author:"火星导师",category:"前端开发",tags:["React","Vue","前端框架"],date:"2024-10-10",views:2890,likes:198,cover:"https://picsum.photos/seed/react-vue/800/400"}],e=[{id:1,title:"企业官网开发",description:"开发一个响应式企业官网，包含首页、产品展示、新闻中心、联系我们等页面",price:"3000-5000",difficulty:"简单",skills:["Vue","HTML","CSS"],duration:"7天",status:"招募中",publisher:"某科技公司",publishDate:"2024-11-05",applicants:5},{id:2,title:"Python 数据采集脚本",description:"采集某电商平台的商品信息，包括价格、评论、销量等数据，需要定时采集",price:"1500-2500",difficulty:"简单",skills:["Python","爬虫","MySQL"],duration:"3天",status:"招募中",publisher:"数据分析公司",publishDate:"2024-11-04",applicants:12},{id:3,title:"小程序商城开发",description:"开发一个微信小程序商城，包含商品管理、购物车、订单管理、支付功能",price:"8000-15000",difficulty:"中等",skills:["小程序","Node.js","MySQL"],duration:"20天",status:"招募中",publisher:"电商创业团队",publishDate:"2024-11-03",applicants:8},{id:4,title:"React 管理后台",description:"开发一个基于 React + Ant Design 的管理后台系统，包含用户管理、权限管理等功能",price:"5000-8000",difficulty:"中等",skills:["React","TypeScript","Ant Design"],duration:"15天",status:"招募中",publisher:"互联网公司",publishDate:"2024-11-02",applicants:15},{id:5,title:"Java 微服务项目优化",description:"优化现有的 Spring Cloud 微服务项目，提升性能和稳定性",price:"10000-20000",difficulty:"困难",skills:["Java","Spring Cloud","Redis","MySQL"],duration:"30天",status:"招募中",publisher:"大型互联网公司",publishDate:"2024-11-01",applicants:6},{id:6,title:"AI 智能客服系统",description:"基于 ChatGPT API 开发一个智能客服系统，支持多轮对话和知识库检索",price:"15000-25000",difficulty:"困难",skills:["Python","AI","NLP","FastAPI"],duration:"30天",status:"招募中",publisher:"AI 创业公司",publishDate:"2024-10-30",applicants:10},{id:7,title:"数据可视化大屏",description:"开发一个数据可视化大屏，展示实时数据和统计图表",price:"4000-7000",difficulty:"中等",skills:["Vue","ECharts","WebSocket"],duration:"10天",status:"进行中",publisher:"物流公司",publishDate:"2024-10-28",applicants:20},{id:8,title:"自动化测试脚本",description:"编写 Web 应用的自动化测试脚本，覆盖主要业务流程",price:"2000-4000",difficulty:"简单",skills:["Python","Selenium","测试"],duration:"5天",status:"招募中",publisher:"软件测试公司",publishDate:"2024-10-25",applicants:7}];export{t as blogPosts,e as orders};
