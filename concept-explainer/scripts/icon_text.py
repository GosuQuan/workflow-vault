#!/usr/bin/env python3
"""每个概念在画面道具上写什么字。

道具（店铺招牌、袋子圆标、合同抬头）里原本写死了「包子铺」「面粉」，
每期片子摆出来都是这几个字，看起来像同一批片子。
这里给每个概念一张表：iconText 会传给模板，道具就按这个字画。

约定：
- 道具是「画面上的一个物件」，字要短（≤4 字），要和该概念的生活场景对得上；
- 例子镜头的 lead（卡片标题）跟 iconText 是两回事，lead 写的是比喻，iconText 是道具上的字；
- 概念换了生活场景，这张表也要跟着换，别让道具和讲稿对不上。
"""
ICON_TEXT = {
    # 第 8–13 期
    "candlestick": "菜场",
    "volume": "土豆摊",
    "moving-average": "",
    "rsi": "",
    "support-resistance": "",
    "pe-ratio": "铺子",
    # 第 14–18 期
    "turnover-rate": "餐馆",
    "short-selling": "典当行",
    "ipo": "奶茶店",
    "dividend": "大米",
    "price-limit": "菜场",
    # 第 19–23 期
    "lockup-expiry": "",
    "northbound": "交易所",
    "dollar-cost-averaging": "存款",
    "etf": "菜场",
    "financial-statements": "便利店",
    # 第 24–28 期
    "st-stock": "面馆",
    "registration-system": "奶茶店",
    "block-trade": "花店",
    "stock-index-futures": "交易所",
    "bull-bear-market": "",
    # 第 29–33 期
    "market-cap": "连锁超市",
    "float-shares": "装修公司",
    "allotment": "份额",
    "ex-dividend": "婚宴",
    "blue-chip": "快递",
    # 第 34–38 期
    "growth-stock": "健身房",
    "value-stock": "五金店",
    "cyclical-stock": "煤场",
    "index-fund": "复印店",
    "fund-manager": "",
    # 第 39–43 期
    "fund-fee": "健身房",
    "fund-nav": "洗衣店",
    "stop-loss": "租车",
    "take-profit": "二手店",
    "position-sizing": "装修",
    # 第 44–48 期
    "risk-reward-ratio": "盲盒",
    "diversification": "水果摊",
    "correlation": "西瓜摊",
    "beta-alpha": "奶茶店",
    "annualized-return": "会员",
    # 第 49–53 期
    "volatility": "渡船",
    "max-drawdown": "缆车",
    "sharpe-ratio": "骑手",
    "market-neutral": "球队",
    "margin-trading": "分期",
    # 第 54–58 期
    "peg-ratio": "营业厅",
    "dividend-yield": "房东",
    "convertible-bond": "小店",
    "dragon-tiger-list": "操场",
    "gap": "票务",
    # 更早的
    "fundamentals": "房本",
    "technical-analysis": "土豆",
    "news": "小吃店",
    "macd": "",
    "policy": "",
}


def for_spec(spec):
    """给 spec 里的 title/example 镜头补上 iconText。"""
    txt = ICON_TEXT.get(spec.get("id", ""), "")
    if not txt:
        return spec
    for s in spec.get("shots", []):
        if s.get("type") in ("title", "example") and s.get("icon") in ("shop", "bag", "contract"):
            s["iconText"] = txt
    return spec
