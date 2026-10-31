Source: https://web.stanford.edu/~jdlevin/Papers/AFP.pdf
Title: 
Fetched: 2026-10-31T06:56:39.753Z

# Auctions versus Posted Prices in Online Markets

Liran Einav, Chiara Farronato, Jonathan Levin and Neel Sundaresan<sup>y</sup>

January 2016

Abstract. Auctions were very popular in the early days of internet commerce,
but today online sellers mostly use posted prices. We model the choice between
auctions and posted prices as a trade-o⁄ between competitive price discovery
and convenience. Evidence from eBay ts the theory: auctions are favored by
less experienced sellers and for idiosyncratic products, and auction listings sell
at a discount but with higher probability relative to comparable posted price
listings. We then show that the decline in auctions was not driven by changes
in the type of sellers and items. Instead, seller incentives changed. We estimate
the demand facing individual sellers at di⁄erent points in time, and document
falling sale probabilities and a fall in the relative demand for auctions. Both favor
posted prices; our estimates suggest the latter is more important for explaining
the shift away from auctions. We provide supporting evidence from a survey
of eBay sellers, and discuss why sellers might use a mix of auctions and posted
prices in order to price discriminate.

We are grateful to Pat Bajari, Nathan Hendren, Preston McAfee, Justin Rao, David Reiley, four anonymous referees, and the Editor (Phil Reny) for helpful comments. We appreciate support from the National
Science Foundation, the Stanford Institute for Economic Policy Research, the Toulouse Network on Information Technology, and the Alfred P. Sloan Foundation. The data for this study were obtained through
a contract between Einav, Farronato, and Levin and eBay Research. Neel Sundaresan was an employee of
eBay at the time this research was done.

<sup>y</sup>Department of Economics, Stanford,
ronato); Microsoft (Sundaresan). Email:
and nsundare@gmail.com.

and NBER (Einav and Levin); Harvard Business School (Farleinav@stanford.edu, cfarronato@hbs.edu, jdlevin@stanford.edu,

---

## 1 Introduction

One of the classic questions in economic theory concerns the best way to make a sale.
Should a seller post a price, run an auction, or try to haggle with buyers? How does this
depend on the good being sold, the prospective demand and the market environment? If a
seller faces buyers with private information about their willingness-to-pay, and there are no
further transaction costs, an auction is optimal (Myerson, 1981; Riley and Samuelson, 1981;
Harris and Townsend, 1981). An auction aggregates information and helps the seller identify
the appropriate buyer and price. However auctions can have high transaction costs. They
take time and require communication with multiple buyers. If buyers appear gradually, are
impatient, or are few in number, price posting may be preferable (e.g. Wang, 1993; Zeigler
and Lazear, 2003). Casual empiricism aligns nicely with these trade-o⁄s. Auctions are used
for art, wine, and sales of large or rarely traded assets. Posted prices are used for more
standardized goods. They became the norm in retail markets after being introduced by
department stores in the 1840s to make shopping more convenient for buyers (Surowiecki,
2011).

In the early days of the internet, many observers speculated that technology would shift
retail markets in the direction of more dynamic pricing mechanisms. The *Economist* (2000)
wrote that the internet had introduced the possibility of a permanent worldwide bazaar in
which no prices are ever xed for long, all information is instantly available, and buyers and
sellers spend their lives haggling to try to get the best deals(see also Hall, 2002). By 2001,
eBay had become a dominant platform for consumer auctions, and was the third-ranked
website in terms of time spent by consumers.<sup>1</sup> Its growth was enabled by the development of
proxy bidding that allowed buyers to submit a maximum bid and have the computer respond
to opponent bids up to this maximum. This lowered transaction costs by allowing bidders
to participate in a dynamic auction without paying constant attention.

Since this time, online commerce has grown enormously but internet auctions have not.
Today most online commerce takes place at posted retail prices. Figure 1 shows the evolution
on eBay: the share of listings and transaction volume attributable to auction sales has fallen

<sup>1</sup>Source: http://blog.compete.com/2007/10/01/top-ranked-web-sites-popularity-2001/.

---

well below fty percent.<sup>2</sup> Figure 2 shows a similar pattern, this time for Google searches
involving the terms online auctions and online prices. Nonetheless, the continuing use
of auctions along with posted prices makes the internet, and eBay, a natural laboratory for
studying how sellers choose between auctions and posted prices, how the results compare,
and how the incentive to use auctions might have changed over time. The goal of this paper
is to address these questions.

We combine a simple model with rich data from eBay. The data include all listings from
2003, when auctions were dominant, to 2009, when posted prices had overtaken auctions.
We use this data to shed light on which items tend to be sold by auction, which sellers
favor auctions, and how a sellers behavior changes as he or she becomes more experienced.
Following Elfenbein et al. (2012, 2015) and Einav et al. (2015), we also take advantage of
a ubiquitous feature of eBays platform, namely that sellers frequently list the same item
multiple times, either simultaneously or over time, while varying their sale format or other
pricing parameters. We construct a large dataset of matched listings during the 2003 to
2009 period, focusing on sellers who listed the same item by auction and by posted price.
There are many such cases, which enables an apples-to-applescomparison of auctions and
posted prices.

The key trade-o⁄ introduced above is that auctions enable price discovery and buyer
competition, but are less convenient for buyers. In Section 2, we propose a model of this
trade-o⁄ to help us interpret patterns in the data. The model is parsimonious. It has just a
few parameters, which capture how reduced uncertainty about an items value, greater retail
competition, and greater demand for convenience all favor posted prices. After describing
the setting and data, we document in Section 4 that the use of auctions on eBay corresponds
broadly with the theory. Auctions are used by smaller and less experienced sellers, for used
goods, and for goods that are more idiosyncratic. Auction listings are also more likely to sell
than matched posted price listings, but at lower prices, a prediction that comes naturally

<sup>2</sup>Figure 1 uses data from the US eBay platform, eBay.com. As shown in Appendix D, the eBay platforms
in other countries across the world, with the exception of India, have experienced similar trends. Note that
Figure 1 also shows a very sharp drop in the share of auction listings in September 2008, due to a change
in eBay policy that allowed thirty-day posted price listings to roll over from one month to the next (goodtill-canceled). The gure omits less prevalent sales mechanisms such as hybrid auctions that allow a
preemptive posted price purchase, or best o⁄er listings that allow a buyer to negotiate down from the
posted price.

---

from the model.

We then turn to the question of why auctions became less popular over time. One immediate hypothesis is that there were changes in the composition of internet sellers, or of items
being sold online. We show in Section 5.1 that on eBay this does not appear to explain much
of the move to posted prices. Instead, the shift to price posting has occurred *within* natural
groupings of sellers and products. A second possibility is a change in consumer preferences
for convenience. Fifteen years ago, internet auctions were a form of online entertainment.
Today, YouTube, Facebook, and other online diversions may have made bidding in auctions
less fun by comparison. Finally, the price discovery benets of auctions may have declined
because of increased retail competition, on eBay and more generally with the rise of Amazon
and improvements in internet search.

Our model captures the latter e⁄ects as increases in distinct parameters the hassle
costof auctions and the best alternativefor buyers u. It suggests that either mechanism
might explain why sellers would be motivated to shift to posted prices. We provide direct
evidence on the changing incentives for sellers in Section 5.2 by documenting the growth
of a large auction discount. In 2003, auction prices were on average within ve percent
of matched posted price sales. By 2009, the discount had grown to over sixteen percent.
The drop was not due to sellers lowering their auction reserve prices. In fact, reserve prices
generally increased relative to matched posted prices. Instead, the growing auction discount
suggests a fall in the demand for auction listings relative to an analogous posted price listing.

We develop this idea further in Section 6. We use variation in posted prices and auction
start prices within sets of matched listings to estimate the combinations of sale probability
and sale price that can be achieved with di⁄erent sale formats. The estimates allow us to
derive listing-level demand curves. Comparing the estimated listing-level demand curves
from 2003 and 2009 leads to a striking observation. Listing-level demand fell sharply for
both formats, but much more for auctions. We connect the demand estimates to the model,
and by calibrating the model parameters infer how changes in competition and buyer preference for posted prices shifted seller incentives. We nd that increased competition did push
sellers toward posted prices, but played a less important role than the secular fall in auction
demand. This is particularly true in categories such as Collectibles, Jewelry and Clothing that feature relatively di⁄erentiated products. In commodity categories such as Electronics
and Computers, the increase in competition plays a bigger role in explaining the shift toward
price posting.

The nal section of the paper provides some broader context and additional evidence.
We discuss the role that changes in eBay policies, such as its search algorithm and listing
fees, might have played in the transition to posted prices. We also look in more detail at
buyer behavior. We show that compositional changes in the set of buyers do not appear to
have driven the reduced demand for auction listings. But we also show that at any given
time, there is signicant heterogeneity in the pool of buyers. Frequent buyers tend to focus
more on auctions, and they get better bargains when they are bidding. This suggests that
customer segmentation could be one reason why sellers have continued to use auctions for
items that are not particularly idiosyncratic or unusual. From this perspective, the rationale
for auctions is less about price discovery and closer to the use of couponing or other strategies
that target price-sensitive buyers. Finally, we provide some supporting evidence for our basic
story by reporting on a survey we conducted of long-time eBay sellers.

Our paper relates to theoretical work on auctions and posted prices, and to research on
online auctions. The theory papers include Wang (1993), Lu and McAfee (1996), Kultti
(1999), and Ziegler and Lazear (2003). Ziegler and Lazear focus on the use of posted prices
in retail markets and their perspective is close in spirit to ours. They propose a model in
which sellers can vary in impatience to sell, and buyers arrive gradually. They show that
posted prices are desirable if the seller is impatient, if buyers arrive slowly, or if buyers have
attractive outside options. Our model similarly captures the idea that better outside options
for buyers, for instance due to increased retail competition, push sellers toward price posting.
There is also a small literature on buy-it-nowauctions (e.g. Budish and Takeyama, 2001),
which we do not study here but analyzed in Einav et al. (2015). This mechanism allows
buyers to preempt an auction by purchasing at a posted price, and provides a way to segment
impatient high-value buyers from price-sensitive ones, an idea we discuss in Section 7.1.

There is also a large literature studying online auctions (Bajari and Hortacsu, 2004, is
an early survey), and several papers that specically compare online auctions and posted
prices. Zeithammer and Liu (2006) and Hammond (2010, 2013) both note the coexistence of auctions and posted prices on eBay, and explain it based on seller heterogeneity. Zeithammer
and Liu (2006) argue that posting an e⁄ective price requires gathering information, which
will be worth the investment only for sellers with larger inventory. Using data from sales of
Canon digital cameras on eBay in September and October 2005, they provide evidence that
sellers with more inventory favor posted prices. Hammond (2010) shows a similar pattern in
sales of compact discs on eBay. Hammond (2013) develops the analysis further by estimating
a model of sale format choice using data on eBay compact disc sales. A key idea is that sellers
with high opportunity costs of selling prefer posted prices (something that is also true in
our model), and Hammond nds that variation in seller opportunity costs can explain the
coexistence of auctions and posted prices in his CD sales data.

Bauner (2011) studies the use of auctions and price posting using eBay sales of Major
League Baseball tickets. He nds that not only seller costs but heterogeneity across buyers,
broadly divided into xed price loversand neutrals,helps to explain the coexistence of
auction and xed price sales. Our discussion of buyer heterogeneity and price discrimination
in Section 7.1 echoes this idea. Sweeting (2012) also provides evidence on auction and
posted price sales in a separate study of Major League Baseball ticket re-sale. Sweetings
paper focuses on dynamic price adjustment, but he observes that auction prices are typically
below posted price transaction levels. Finally, Ariely and Simonson (2003) and Malmendier
and Lee (2011) analyze auction prices relative to posted prices in an earlier time period and
document some cases where auction prices have been anomalously high.

## 2 A Model: Price Discovery versus Convenience

We start by modeling a sellers choice of sales mechanism. The model is designed to emphasize the trade-o⁄ between price discovery and convenience. The model is extremely
parsimonious, but it allows us to show how buyer preferences, or changes in competition
or information, can a⁄ect the optimal choice of sales mechanism. We also discuss some
extensions of the model later in the paper.

A seller has a single item to sell, and a cost *c* of making the sale. We assume there
are two or more buyers, each with the same value *v* for the item, and a common xed reservation utility *u.* We assume that *v* is drawn from a log-concave distribution *F,* where
the distribution (but not the realization) is known to the seller.<sup>3</sup> The seller can choose
between posting a price or running a second-price auction. If the item is sold via auction,
there is a hassle cost that reduces the buyer valuation from *v* to a lower amount *v,* where
is assumed to be identical across buyers and known to the seller.

The sellers problem is to choose a sales mechanism, and either a posted price or a reserve
price. Suppose the seller opts for a posted price *p.* The item will sell if *v u p,* or with
probability *QF* (p) = 1 *F* (p+u). So the expected prot isF(p) = (*p c)QF* (p). If instead
the seller runs an auction, and sets a reserve price *r,* the item will sell if *v u r,* or
with probability *QA* (r) = 1 *F* (*p* + *u* +). If the item does sell, the auction price will be
v u, so the expected price conditional on sale is p<sub>A</sub> (r) = E [v u j v u r].
The sellers expected prot is therefore <sub>A</sub> (r) = (p<sub>A</sub> (r) c)QA (r).

$$
p.
$$

$$
v-u\geq p,
$$

$$
Q_{F}(p)=1-F(p+u)
$$

$$
\pi_{F}\left(p\right)=(p-c)Q_{F}\left(p\right)
$$

$$
r,
$$

$$
v-u-\lambda\geq r
$$

$$
Q_{A}(r)=1-F(p+u+\lambda)
$$

$$
v-u-\lambda
$$

$$
p_{A}\left(r\right)=\mathbb{E}\left[v-u-\lambda\mid v-u-\lambda\geq r\right]
$$

$$
\pi_{A}(r)=\left(p_{A}(r)-c\right)Q_{A}(r)
$$

Figure 3 illustrates the di⁄erence between the two sale mechanisms. The black line shows
the posted price demand curve, i.e. for any price *p,* the probability of sale is *QF* (p). The
gray line shows the implied auction demand curve. That is, each possible reserve price
r is converted to its implied sale probability *QA* (r) and the expected price conditional on
sale p<sub>A</sub> (r). The demand curves are drawn assuming that consumer values are distributed
uniformly on [0;1], with *u* = 0 and = 0: *2.* The dashed gray line shows the probability of
sale associated with di⁄erent reserve prices, that is, the auction sale probability *QA* (r) for
each reserve price *r.*

$$
p,
$$

$$
Q_{F}\left(p\right)
$$

$$
Q_{A}\left(r\right)
$$

$$
p_{A}\left(r\right)
$$

$$
\left[0,1\right]
$$

$$
u=0and\lambda=0.2
$$

$$
Q_{A}\left(r\right)
$$

An immediate observation is that the posted price demand curve is steeper than the
auction demand curve.<sup>4</sup> This is intuitive: the auction uniformly reduces the willingness to
pay of all buyers including those with the highest value, but it also creates competition that
increases the nal price above the reserve price. The second e⁄ect is largest for low reserve
prices (or high sale probability). Both e⁄ects are visible in the picture if we consider the
auction sale curve. The vertical distance between the posted price demand curve and the

<sup>3</sup>In Appendix A, we discuss a more general version of the model in which there are *n* 1 bidders, and the
value of bidder i is given by v<sub>i</sub> = v + w<sub>i</sub>, where v is common across bidders and w<sub>1</sub>;:::;w<sub>n</sub> are independent
across bidders. Under appropriate distributional assumptions, all of the comparative statics discussed in this
section continue to hold in this more general model.

$$
n\geq1
$$

$$
v_{i}=v+w_{i}
$$

$$
w_{1},...,w_{n}
$$

<sup>4</sup>More generally, assuming *F* is log-concave, then so long as E[v] <u><em>v,</em></u> where <u><em>v</em></u> is the lowest possible
value of *v,* the xed price demand curve will start above the auction demand curve and cross it exactly once
to end below it.

$$
\lambda\leq\mathbb{E}[v]-\underline{v}
$$ auction sale curve is the hassle cost, while the distance between the auction sale curve and
auction demand curve represents the e⁄ect of competition the expected amount by which
the auction price will rise above the reserve price.

Now consider the sellers choice of sale format. We will not take the view that every seller
chooses the optimal sales strategy for every listing. Indeed our empirical approach will be
premised on the idea that sellers engage in considerable experimentation. Nonetheless, it is
useful to consider the prot-maximizing incentives. A prot-maximizing seller will want to
choose a point on the upper envelope of the demand curves: using a xed price if she aims
to sell at a high price, and an auction if she aims to sell with high probability. For a xed
price listing, the optimal price *p* maximizesF(p) = *(p c)* [1 *F* (*p* + u)], and satises
1 F (p
the rst order condition: p = c + <sup>+u)</sup>. For an auction, the optimal reserve price is
<sub>f</sub> <sub>(</sub><sub>p</sub> +u)
r = c. Overall, the seller does best to use a posted price if and only ifF(p) <sub>A</sub> (r).

$$
p^{*}
$$

$$
\pi_{F}\left(p\right)=\left(p-c\right)\left[1-F\left(p+u\right)\right]
$$

$$
p^{*}=c+\frac{1-F(p^{*}+u)}{f(p^{*}+u)}
$$

$$
r^{*}=c
$$

$$
\pi_{F}\left(p^{*}\right)\geq\pi_{A}\left(r^{*}\right)
$$

The model gives rise to several comparative statics predictions. (1) All else equal, a
higher level of *c* pushes the seller toward a posted price. For the example shown in Figure 3,
an auction is optimal for *c.* 0: 317 while a posted price is preferable for *c* & 0: 317. (2) All
else equal, a higher level of *u* (i.e. lower buyer value relative to the next best alternative)
also pushes the seller toward a posted price. For instance, if we x c = 0: 3 in the example
of Figure 3, a posted price is optimal if and only if *u* 0: 017. (3) Finally, a higher level of
pushes the seller toward a posted price by directly making auctions less attractive.<sup>5</sup>

$$
c\lesssim0.317
$$

$$
c\gtrsim0.317
$$

$$
c=0.3
$$

$$
u\geq0.017
$$

Another prediction of the model is that (under some additional restrictions on) conditional on using a posted price, a seller will optimally choose a higher *p* and lower *QF* (p),
than if she sells by auction, in which case using the optimal reserve price *r* = *c* implies a
probability of sale equal to QA (c) and expected price p<sub>A</sub> (c). Below we will see that this
general pattern holds in the data: if we look at sellers who have tried using posted prices
and auctions to sell a given item, their sale rate is higher with auctions but their expected
price is lower. These observations suggest some simple tests of the model, and a way to
disentangle possible explanations for the shift from auctions to posted prices over time.

$$
Q_{F}\left(p\right)
$$

$$
r^{*}=c
$$

$$
Q_{A}
$$

$$
p_{A}\left(c\right)
$$

<sup>5</sup>Reduced uncertainty about buyer values will also make posted prices more attractive. Specically, if the
seller has access to a signal *z* that is informative about *v,* this will increase the expected prot from posted
price, but have no e⁄ect on the expected auction prot. In a related but somewhat di⁄erent model, Wang
(1993) also has shown that a reduction in the dispersion of *F* will favor price posting.

$$
v,
$$

---

## 3 Data and Setting

Our analysis focuses on eBay, which started in 1995 purely as an online auction site. Initially
eBay was known for used and idiosyncratic items famously, an early item sold was a broken
laser pointer and for diverse small-time sellers (Lucking-Reiley, 2000). It has evolved into
a vast marketplace that includes large retailers such as Buy.com and ToysRUs, and has
over 80 billion dollars in annual transactions. In the summer of 2002, eBay began allowing
sellers to list items at posted prices using the Buy it Now(BIN) format,<sup>6</sup> and transactions
have shifted steadily toward this format, as shown in Figure 1.

Two features make eBay an interesting environment to study pricing mechanisms. The
rst is the coexistence of auctions and posted prices, which allows us to look at which sellers
choose to run auctions and for what types of goods, and to compare the performance of
auctions and posted prices in a controlled fashion. The second is the transition toward price
posting, which allows us to ask what features of the economic environment might lead sellers
to change sale formats. We will start with the cross-sectional analysis, before looking at the
transition from auctions to posted prices.

Our analysis makes use of two datasets. The rst consists of all listings on eBay.com
(eBays US platform) except auto and real estate listings. Autos and real estate have a
di⁄erent institutional structure. The second is a large sample of matched listings, that
is situations where a seller lists the same item multiple times, either simultaneously or
sequentially. We use matched listings to compare auction and posted price outcomes holding
the seller and the item xed. Elfenbein et al. (2012) introduced matched listings to study
charity auctions, and we used them in Einav et al. (2015) to study shipping fees, price
dispersion, reserve prices, and hybrid auctions.

To construct the matched listings sample, we start with all listings posted in 2003, 2005,
2007, and 2009 by a random 50% sample of eBay sellers.<sup>7</sup> We group these into matched sets,
where a match means the listings have a common seller, a common ten-word item description
and were posted in the same calendar year. We drop a small number of sets (0.8% or less

<sup>6</sup>The hybrid BIN auction format had been introduced earlier. We return to this format briey in Section
7, and see also Einav et al (2015).

<sup>7</sup>The 50% sample is used to keep the size of the data manageable.

---

in each of the years) where the average posted price is above $10,000, or where there is an
outlier sale at a price more than ve times the average. Because our goal is to compare
auctions and posted prices, we drop listings with less common formats, such as hybrid buy
it now auctions or best o⁄er listings. We then select the matched sets that include at
least four listings by auction and four by posted price, at least ten listings overall, and at
least one auction and one posted price sale. This leaves at least 20,000 matched sets and
1,000,000 listings for each year.

The matched listings data is large-scale but not a random sample of eBay listings. It
excludes listings that are truly one of a kind (we will see below that these are mostly
auctions). It also excludes sellers who use only auctions or only posted prices. Indeed, given
our focus on the choice of sale mechanism, it might seem odd to focus on sellers who use
both formats. However, an overwhelming feature of the data is that sellers very commonly
do use both auctions and posted prices, and persist in doing so even if they come to favor
one format most of the time. Below we will discuss why in certain cases it might be protmaximizing to use both formats, but our general view is that online sellers engage in a great
deal of experimentation, and there are few costs of doing this, so it is not surprising that
they use multiple sale formats for a given product.<sup>8</sup>

The underlying assumption in using matched listings is that once we x the seller, the
item and the time window, variation in sale format will be unrelated to market demand. A
potential concern is that sellers may switch between formats over the course of a products
life cycle, or in response to less predictable changes in demand. One way to address this is
to focus on listings posted in a short time window, so that demand conditions are stable.
The drawback is that this restricts the size of matched sets. In the main paper, we use the
matching denition above, but in Appendix C we repeat the analysis using a shorter threemonth window to match listings. Appendix C also repeats the analysis for six additional
specications in which we focus in di⁄erent ways on seller-item pairs for which demand over
time or the mix of sale formats was relatively stable.

Finally, our main outcome variables are whether a listing sold, and at what price. Posted

<sup>8</sup>Appendix Table B1 provides a comparison of the matched listing sample with all eBay listings and with
various intermediate samples.

---

price listings often last for up to 30 days, and can allow for the sale of multiple units,
something that became common in the later years of the sample. The typical auction lasts
a week, and auctions are always for a single unit. For comparability, we dene an auction
listing to be successful if it resulted in a sale, and a posted price listing to be successful if it
sold at least one unit within the rst week.<sup>9</sup> We also dene for each matched set of listings a
*reference value* equal to the items average price across all xed price listings in the set. Then
to facilitate price comparisons across heterogeneous products, we dene for each successful
listing a normalized sale price equal to the sale price divided by the items reference value.
We also dene the normalized start price for each auction as the start price divided by the
reference value. So an item that lists on average for $100 and is o⁄ered by auction with a
start price of $50 has a normalized start price of 0.5. If the item subsequently sells for $95,
its normalized sale price is 0.95.

## 4 Internet Auctions and Posted Prices

We start by using listings from a single year (2009) to show that sellers favor auctions for
items that are used or unique, or when the seller has less eBay experience. The prevalence of
used and unique goods helps explain why auctions are common in some product categories
but less so in others. We then show that when a seller uses both auctions and posted prices to
sell a given item, the auction listings are more likely to sell, but at a lower price. This holds
across essentially every product category, and aligns with the theory we described above.

### 4.1 Who Sells What by Auction?

Auctions are attractive when it is di¢ cult for the seller to know the appropriate price: either
because the item is idiosyncratic, or because demand is uncertain, or because the seller has
relatively little experience. Auctions also may be attractive if the seller has little interest in
keeping the item or trying a second time to sell it. Because eBays platform is so large and

<sup>9</sup>Due to the way the data is archived, we do not observe the exact timing of sales of multi-unit listings
that eventually have multiple sales. We therefore use the distribution of time until sale for single-unit postedprice listings to convert the overall sale rate of multi-unit listings to sale rate within a week. The conversion
assumption is that the distribution of rst sale times, conditional on sale, is the same for multi-unit and
single-unit posted-price listings.

---

diverse, and because of the prevalence of matched listings, we can assess these predictions
in a relatively controlled way.

The data clearly show a greater prevalence of auctions for items that are more idiosyncratic. One can dene idiosyncratic items in various ways. One is to distinguish used and
new goods. To the extent that it is harder to nd comparable prices, or there is more uncertainty about buyer valuations, we expect auctions to be more common for used goods.
To look at this, we identify all auction and posted price listings in 2009 that were labeled as
either usedor new(i.e. the word usedor newappears in the items 10-word listing
title). Of the used item listings, 79% were o⁄ered by auction, compared to 44% auctions for
the listings which include the word newin the listing title.

Another way to identify idiosyncratic items is to distinguish between items that are part
of a matched set (i.e. the seller o⁄ered the product for sale in multiple listings) versus
listings that are unique in the sense that the seller did not o⁄er another listing with the
same title. Around 73% of listings in 2009 have a matched or duplicate listing, but there
are many millions of unique listings. Generally, matched listings are products that the seller
is sourcing or has multiple units in inventory, whereas unique or truly idiosyncratic items
(e.g. a lock of Justin Biebers hair) would have no match. In 2009, about 75% of the unique
listings were auction listings, compared to 57% of the matched listings.<sup>10</sup>

Product characteristics help to explain why auctions are more or less prominent across
broad product categories. Figure 4 shows that across eBays product categories, the categories that have a higher fraction of newor duplicate listings (and hence less idiosyncrasy)
have signicantly more posted price listings. For instance, auctions are commonly used for
collectibles and clothing, but much less prevalent for electronics or computers. A similar
pattern also shows up for earlier years.

Seller experience is another important determinant of sale format. To categorize sellers,
we rely on eBays internal classication which is based on past eBay transaction volume. We
compare experienced (business) sellers and inexperienced (occasional) sellers. There

<sup>10</sup>Note that these numbers make auctions look more prevalent than would appear to an eBay buyer. The
reason is that xed price listings generally remain active for at least 30 days, whereas the most common
auction length is 7 days. So a consumer who randomly sampled an active listing would see a much smaller
fraction of auction listings compared to posted prices.

---

are also two groups of sellers with intermediate experience. Business sellers are much more
likely to use posted prices. Their listings are 65% posted price, compared to only 13% for
occasional sellers. Sellers also gravitate toward posted prices as they gain experience. To see
this, we consider all sellers who entered the market between 2004 and 2008, and were active
for at least two years. For this group of sellers, the second-year listings were about three
percentage points more likely to be posted price than their rst-year listings, controlling for
the overall growth of posted prices over time.<sup>11</sup>

### 4.2 Comparing Matched Auctions and Posted Prices

In our model, a seller who uses an auction should sell with higher probability but at a lower
price than if she uses a posted price (assuming the posted price and auction start price are
set optimally). This pattern higher auction success rates but lower prices is a general
feature on eBay. Looking at the complete data for 2009, 42 percent of auction listings sold
compared to 25 percent of posted price listings. And the average auction sale price was $40
compared to $67 for posted price sales. Of course, the items being sold with these formats
are not the same, as we have just seen. This motivates our use of matched listings to compare
sale probabilities and prices.

We start by comparing the probability of sale when a specic seller sells a specic item
by auction and posted price. We use the following regression approach. Let *i* index sets of
matched listings, and j index listings within a set. Let A<sub>ij</sub> be an indicator equal to one if
the listing is an auction, and q<sub>ij</sub> be an indicator equal to one if the listing results in a sale.
We compare success rates using a linear probability model with seller-item xed e⁄ects:

$$
A_{ij}
$$

$$
j
$$

$$
q_{ij}
$$

$$
q_{ij}=\alpha_{i}+\beta A_{ij}+\varepsilon_{ij}.
$$

(1)

In this specication,iis the average sale probability for posted price listings of item *i,* and
is the extra sale probability for auction listings.

$$
\alpha_{i}
$$

$$
i,
$$

$$
\beta
$$

<sup>11</sup>This result comes from a regression in which the dependent variable is the share of posted-price listings for
a seller in his second year on eBay minus the share in his rst year. The right-hand-side is the corresponding
di⁄erence on eBay overall over the same two years. The number we report is the constant term. As discussed
below, there is little evidence of additional cohort-specic patterns after the second year.

---

We similarly can compare transaction prices of successful auction and posted price listings. Letting p<sub>ij</sub> denote the transaction price (posted price or nal auction price), we estimate
the following regression model on successful sales:

$$
p_{ij}
$$

$$
\log p_{ij}=a_i+bA_{ij}+e_{ij}.
$$

(2)

Here, the coe¢ cient *b* can be interpreted as the price premium (conditional on sale) for an
auction listing relative to a xed price listing of the same item by the same seller. Equivalently, the expected (log) auction price conditional on sale for item i is a<sub>i</sub> + b, where a<sub>i</sub> is
the average (log) price of the posted price transactions of item *i.*

$$
a_{i}+b
$$

$$
a_{i}
$$

Estimating these regressions on the 2009 sample shows that auction listings are more
likely to be successful than their matched posted price listings ( = 0: 115, s.e. 0: 0005)
but conditional on success, auction prices are lower. The auction discount is substantial
(*b* = 0: 165, s.e. 0: 0005). Neither estimate is driven by a particular class of products. We
illustrate this point in Figure 5. In Figure 5(a), we plot the average posted price success rate
(the average <sub>i</sub>) for each category against the average auction success rate in the category.
The category averages place equal weight on items in the category. Figure 5(b) is an analogous plot of average sale price.<sup>12</sup> Auction success rates are higher in every category except
jewelry, often by a wide margin. Auction prices are below matched posted prices in every
category.

$$
\beta=0.115
$$

$$
(b=-0.165
$$

$$
\alpha_{i}\big)
$$

In comparing matched listings, it is potentially useful to distinguish two scenarios. The
rst occurs when a seller runs an auction while contemporaneously o⁄ering the same item
by posted price. The second occurs when a seller uses both formats but at di⁄erent times.
When listings are contemporaneous, eBays search algorithm tends to separate matched
listings, so buyers may not make direct comparisons. But if they do, one might expect the
auction price to be lower because of the ability to substitute to the posted price. In this
sense, the sequential scenario arguably ts more cleanly with our theoretical model, where
the outside option (u) is exogenous. In the Appendix, we replicate the analysis separately
for these two situations. The di⁄erence in success rates is similar in the two subsamples,

<sup>12</sup>The second panel shows prices in levels rather than logs, so it is generated from a price regression
specied in levels. The gure looks similar for a log specication.

---

while the estimated auction discount is larger for auctions with a contemporaneous posted
price (18.2% versus 14.4%). Appendix Table B3 and Appendix Figure B1 provide full details
on these alternative specications.

## 5 The Decline of Internet Auctions

We now turn to the decline of auctions illustrated in Figure 1. We show that changes in the
set of sellers and items being sold cannot easily explain the decline. Instead it appears that
seller incentives have shifted over time. We provide some initial evidence for this by looking
at changes in the auction discount.

### 5.1 Changing Composition of the Market

One natural hypothesis about the decline in auctions is that the marketplace has evolved:
from an environment where consumers sold each other unique items such as dolls or collectibles, towards a retail channel for business sellers. There is evidence to support this shift.
The share of idiosyncraticlistings (i.e. those without a matched listing) declined from 32
percent to 25 percent between 2003 and 2009. And even as late as 2005, business sellers
accounted for just 16 percent of listings; by 2009 they accounted for 27 percent.

However, these compositional changes do not have much power in explaining the shift
toward posted prices. One way to see this is to decompose the overall growth in posted price
transaction volume into changes in the share of volume by di⁄erent types of sellers, changes
in the shares of di⁄erent product categories, and changes that occurred within seller-product
classications. Because 2005 is the rst year for which we have the data that allow us to
construct the seller classication, we do this for 2005 to 2009, a period which captures the
sharpest shift in sales formats.

Dene *Z* = 21: 1% to be the overall share of posted price transaction volume (in dollars)
in 2005 and *Z<sup>0</sup>* = 51: 6% the corresponding share for 2009. Let *s* index eBays seller classications (four groups ranging from occasionalto business) and c index eBays 33 product
categories. Next, letc;sdenote the share of volume in item category *c* and seller category *s*
P
in 2005, letc=c;sdenote the share of volume in item category c, and letsjc= <sub>c;s</sub>=<sub>c</sub>
s

$$
\sigma_{c,s}
$$

$$
\sigma_{c}=\sum_{s}\sigma_{c,s}
$$

$$
\sigma_{s|c}=\sigma_{c,s}/\sigma_{c}
$$ denote the share of volume in seller category *s* within item category *c,* also in 2005.

Using <sup>0</sup>s to dene the corresponding quantities for 2009:

$$
\sigma^{\prime}\mathrm{s}
$$

$$
\begin{array}{r l r}{Z^{\prime}-Z}&{=}&{\sum_{c,s}Z_{c,s}^{\prime}\sigma_{c,s}^{\prime}-\sum_{c,s}Z_{c,s}\sigma_{c,s}\quad(3}\\ &{=}&{\sum_{c,s}Z_{c,s}\sigma_{s|c}\left(\sigma_{c}^{\prime}-\sigma_{c}\right)+\sum_{c,s}Z_{c,s}\left(\sigma_{s|c}^{\prime}-\sigma_{s|c}\right)\sigma_{c}^{\prime}+\sum_{c,s}\left(Z_{c,s}^{\prime}-Z_{c,s}\right)\sigma_{c,s}^{\prime}.}\end{array}
$$

(3)

The rst term captures the shift toward posted prices due to a change in the composition
of products (e.g., from collectibles to electronics). The second term captures the shift due to
changes in the sellers within product categories. The nal term is the average change within
seller-product groupings. Almost all of the shift is attributable to the nal component.
Of the overall 30.5 percentage point increase in posted price transaction volume, the nal
term is responsible for 25.7 percentage points.<sup>13</sup> Changes in product composition account
for the vast majority of the remainder (4.6 percentage points out of 4.8), and the increase in
business sellers has almost no e⁄ect. This conclusion remains essentially identical when we
break down each product category further into listings that do and do not have a matched
listing. This additional decomposition does not help explain the change in listing format.

Another way to look at compositional changes is also informative. Suppose that early
sellers were primarily consumers o⁄ering idiosyncratic items, while later arrivals tended to
be professionals o⁄ering retail items. Then later cohorts of sellers might be more likely to
use posted prices. To examine this, we group sellers based on the year during which they
rst sold an item on eBay (all sellers who joined prior to 2002 are grouped together). Figure
6 then plots for each cohort the fraction of their revenues that were posted price, and how
this fraction has evolved over time. The gure shows the rst year e⁄ect noted earlier,
with the newest sellers favoring auctions more than the platform average. However, apart
from this modest new cohort e⁄ect, di⁄erent cohorts of sellers behave in remarkably similar
fashion at any given point in time, with all cohorts evolving together toward posted prices.

<sup>13</sup>The prevalence of posted prices rose in almost every seller-product category cell. Of the 4 33 = 132
cells, the posted price share has increased in 131 of them.

---

### 5.2 The Increasing Auction Discount

The shift from auctions to posted prices seems to have occurred for every type of seller and
every category of product. This suggests looking at whether, for a given seller o⁄ering a
given item, the incentive to use auctions has decreased. To explore this, we ask whether the
performance of auction listings relative to matched posted price listings has declined over
time. In particular, we re-estimate regressions (1) and (2) separately for each year. Recall
that the rst regression identies the average di⁄erence in success probabilities for matched
auction and posted price listings. The second regression identies the average price di⁄erence
between matched auction and posted price sales.

Figure 7(a) displays, for each year, the success rate of auction and posted prices. The
black line plots the average sale probability for a posted price listing, i.e. the average of
the estimated <sub>i</sub>s for each year. The grey line plots the corresponding sale probability for
auction listings, computed as the xed price sale probability for that year plus the estimated
. Two features stand out. The average sale probability for both formats has declined
substantially. For posted prices, the average sale rate in our sample fell from 40.3% to 25%
between 2003 and 2009. However, the di⁄erence across formats (the estimated), has not
changed much. It starts at about 8% in 2003, declines a bit, and then increases to 11% in
2009.

$$
\alpha_{i}\text{'s}
$$

$$
\beta.
$$

$$
\beta)
$$

Figure 7(b) displays, for each year, the estimated price di⁄erential for matched listings
(the *b* coe¢ cients).<sup>14</sup> The auction discount increased dramatically over time. In 2003, sellers
o⁄ering a given item by auction and posted price received 4.7% less for their auction sales. In
2009, the di⁄erence had grown to 16.5%.<sup>15</sup> The average price for posted price sales remained
very similar over time in our sample, despite turnover in the set of items and sellers.<sup>16</sup> The
average log posted price was 3.1 in 2003 and 3.0 in 2009.

<sup>14</sup>The regression results underlying Figure 7 are available in Appendix Table B2.

<sup>15</sup>Similar to above, we also can consider the auction discount for listings with and without a contemporaneous posted price. For auctions with concurrent posted price listings, the auction discount has increased
from 11.3% in 2003 to 18.2% in 2009, while for auctions with no concurrent posted price listing the discount
has increased from 2.2% to 14.4%. So similar to above, the discount is bigger if there is a contemporaneous
posted price, but the increase in the discount does not depend much on exactly how we set up the posted
price comparison.

<sup>16</sup>That is, the average (across items) of the a<sub>i</sub>s. To construct this average we use all items in the sample
(which were all sold at least once in each format, given our sample restrictions), and weight each item by
the number of sales in each format. We use the same average in Figure 7(a).

$$
a_{i}\mathrm{^{'}s}
$$

---

These results together suggest two important changes over time: a general fall in the
success rate of item listings, and a fall in the relative demand for auctions that has reduced
auction prices relative to comparable posted prices. Several pieces of evidence add additional
context. The rst is that the growing auction discount was not driven by sellers using lower
auction start prices over time. In fact, during our sample period, sellers shifted toward
slightly *higher* reserve prices, so the increase in the auction discount resulted from a fall in
auction sale prices conditional on reserve prices. We also can see further evidence of a drop
in auction demand by looking at the number of bidders participating in successful auctions.
In 2003, successful auctions had an average of 3.98 unique bidders, and 33% of successful
auctions had only a single bidder. By 2009, the average number of bidders had fallen to 3.19
and the share of successful auctions with a single bidder had increased to 45%. We provide
details on these points in Appendix Figures B2, B3 and B4.

## 6 Explaining the Decline of Auctions

The growing auction discount provides a fairly strong indication that seller incentives have
shifted. At the same time, this simple measure does not cleanly separate shifts in the demand
a seller faces due to changes in buyer preferences, or in competition from shifts in
pricing behavior. In this section, we use variation in sellerspricing behavior to estimate the
trade-o⁄ sellers face between probability of sale and expected price for both posted price and
auction listings. These estimates can be interpreted as residual, or listing-level demand
curves. We use the estimates at various points in time to map back to the parameters in the
theoretical model that determine sellersincentives to use auction or posted price listings.

### 6.1 Estimates of Listing-Level Residual Demand

To estimate listing-level demand, we exploit the variation in auction start prices and posted
prices within sets of matched listings. The variation in auction start prices is very large. The
average standard deviation in auction start prices within a matched set of listings is 25% of
the items reference value, as reported in Table 1. The variation in posted prices is not as
dramatic. Nevertheless, the average standard deviation in posted prices within a matched set of listings is still over 10% of the items reference value.

We consider the case of auction demand rst. We start with all auction listings in our
matched listings data, and estimate separately for each year the probability of sale as a
function of the auction start price:

$$
q_{i j}=\alpha_{i}+g\left(s_{i j}^{n}\right)+\varepsilon_{i j}.
$$

(4)

In this specication, i indexes sets of matched listings, *j* indexes listings within a set,
and q<sub>ij</sub> is an indicator variable equal to one if the auction results in a sale. The key pricing
variable is the normalized start price, s<sup>n</sup><sub>ij</sub>. It is equal to the start price s<sub>ij</sub> divided by the
reference value for item *i.* The normalization allows for a comparison of items of di⁄erent
value. We specify the function *g(* ) exibly by allowing separate dummy variables for di⁄erent
levels of the normalized start price.<sup>17</sup> In this regression and those that follow, we weight
each matched set of listings by its total number of listings.

$$
j
$$

$$
q_{ij}
$$

$$
s_{ij}^{n}
$$

$$
s_{ij}
$$

$$
g(\cdot)
$$

We estimate a parallel regression for the nal auction price. Here we restrict attention
to successful auctions and estimate for each year:

$$
p_{ij}^{n}=a_{i}+h\left(s_{ij}^{n}\right)+e_{ij}.
$$

(5)

The normalized price p<sup>n</sup><sub>ij</sub> is the nal auction price divided by the items reference value.
Again, *h(* ) is estimated exibly by allowing separate dummy variables for each level of the
normalized start price.

$$
p_{ij}^{n}
$$

$$
h\big(\cdot\big)
$$

The last step is to combine the regression estimates and trace out an auction demand
curve for each year. For each value of the normalized start price s<sup>n</sup>, we consider the locus
^ (
q (s<sup>n</sup>) = + ^g (s<sup>n</sup>); p<sup>n</sup> (s<sup>n</sup>) = a + h s<sup>n</sup>), where and a are the average xed e⁄ects.<sup>18</sup> This
construction yields, for each possible start price, the probability of sale and the *expected* sale
price (if there *is* a sale). Note that focusing on expected auction prices, we put aside the
possibility that sellers might prefer posted prices in order to avoid price variability; this idea

$$
s^{n}
$$

$$
\overline{{q}}\left(s^{n}\right)=\overline{{\alpha}}+\hat{g}\left(s^{n}\right),\overline{{p}}^{n}\left(s^{n}\right)=\overline{{a}}+\hat{h}\left(s^{n}\right)
$$

$$
\overline{\alpha}
$$

$$
\overline{a}
$$

<sup>17</sup>Specifically, we categorize the (normalized) start price to the following bins: [0-0.3], (0.3-0.4], (0.4-0.5], (0.5-0.6], (0.6-0.7], (0.7-0.8], (0.8-0.9], (0.9-1], (1-1.1], (1.1-1.2], and >1.2.

<sup>18</sup>Here we dene as the weighted average of the xed e⁄ects <sub>i</sub>, weighting each matched set i by its total
number of listings. We use the same weighting in constructing *a.*

$$
\alpha_{i},
$$ is discussed by Chen et al. (2013).

We also estimate listing-level demand for posted price listings, again separately for each
year. This exercise is conceptually more straightforward. We estimate the xed e⁄ects linear
probability model:

$$
q_{i j}=k_{i}+m\left(p_{i j}^{n}\right)+\eta_{i j}.
$$

(6)

Here q<sub>ij</sub> is an indicator equal to one if the listing results in a sale, and p<sup>n</sup><sub>ij</sub> is the normalized
price of the listing (equal to the listing price divided by the items reference value). To
estimate *m(* ) we specify separate dummy variables for di⁄erent levels of the normalized
price.<sup>19</sup> Note that with this exible specication, the variation in posted prices within
matched sets of listings limits the range over which we can obtain a demand estimate.

$$
q_{ij}
$$

$$
p_{ij}^{n}
$$

$$
m(\cdot)
$$

Figure 8 presents the estimated demand curves using the 2003 and 2009 samples.<sup>20</sup> One
prediction of the theory is apparent. In both years, the posted price demand curve is steeper
than the auction demand curve. Their relative positions, however, look quite di⁄erent in
2003 and 2009. In 2003, the estimated auction demand lies mostly above the posted price
demand. A seller facing these residual demand curves would be better o⁄ using an auction,
unless her marginal cost was extremely high. In 2009, the auction demand lies below the
posted price demand for a wide range of prices. For a seller facing these residual demand
curves, the optimal sale format would depend on marginal cost.

The estimates in Figure 8 involve averaging over a range of heterogeneous items. It is
informative to repeat the exercise focusing on more narrowly dened groups. To do this, we
used the characteristics described earlier to rank the eBay product categories from most
idiosyncratic to least idiosyncratic.<sup>21</sup> We then select the ve most idiosyncratic and

<sup>19</sup>The pricing variation for posted-price listings is not as rich as it is for the auction listing. The specic
(normalized) price bins we use are [0-0.7], (0.7-0.8], (0.8-0.85], (0.85-0.9], (0.9-0.95], (0.95-1.05], (1.05-1.1],
and >1.1.

<sup>20</sup>The underlying regression results are available in Appendix Table B4 and Figure B5.

<sup>21</sup>To construct the ranking, we used a large random sample of 2009 listings. For each category, we
constructed the following variables: share of items that are classied in the eBay catalog (which is a database
of products that includes unique product codes, such as ISBN for books, or CNET for digital cameras), share
of sales from multi-unit listings, share of listings with the word new in the title, and share of duplicate
listings. We then used principal components to assign each category a one-dimensional score, with a high
score corresponding to less idiosyncraticand a low score corresponding to more idiosyncratic.Appendix
Table B5 provides more details. One point of caution is that although this classication seems quite natural,
the items from the idiosyncratic categories that make it into our matched listings sample are still retail items,
in the sense that the seller is trying to sell multiple units. Hence we do not include the truly one-of-a-kind ve least idiosyncratic categories from the largest fteen categories. This gives us a set of
idiosyncratic categories (Collectibles, Fan Shop, Toys, Jewelry, and Clothing), and a set of
commodity categories (Electronics, Computers, DVDs, Health, and Phones).

Figure 9 presents separate demand estimates for each year and group of categories.<sup>22</sup>
The estimates for the idiosyncratic categories show that the average listing-level demand for
auctions dominated posted prices in 2003. By 2009, however, the auction demand curve had
shifted considerably, making posted prices more attractive across a fairly wide price range.
In contrast, the average demand estimates for the commodity categories suggest that posted
prices were attractive even in 2003. By 2009, posted prices had become even more attractive,
but only because both demand curves shifted inward by approximately the same amount.
We return to the interpretation of these shifts below.

### 6.2 Identifying Seller Incentives

The estimates in Figure 8 show a clear shift in the relative demand for auctions over time.
They also can be viewed as the empirical analogues of the theoretical demand curves in
Figure 3. In this section, we tighten the connection. We use the demand estimates to
calibrate the key parameters of the model. While the model is obviously too parsimonious
to capture the heterogeneity of the many thousands of sellers and items in the data, the
exercise is nonetheless useful to place some structure on how and why seller incentives have
shifted over time. We do this both on average across all categories and for the idiosyncratic
and commodity categories dened above.

The theoretical model derived listing demand curves from three parameters: the distribution of consumer valuations *F(* ), the utility from the next best alternative *u,* and the auction
disutility. Each might have changed over time. Roughly, one might think of changes in
the reservation utility *u* as capturing intensied competition, perhaps due to consumers being able to search more easily for alternative products. In contrast, changes in the auction
disutility are a potential proxy for increased online entertainment options that may have
made auction bidding less fun or exciting in comparison.

$$
F(\cdot)
$$

$$
\lambda
$$

items that might come to mind in thinking about an idiosyncratic category such as Collectibles.

<sup>22</sup>The underlying regression results are available in Appendix Tables B6(a), B6(b), and B6(c).

---

We begin by estimating. We already observed that in the theoretical model could be
identied as the vertical distance between the xed price demand curve and the auction sales
curve. To see why, recall that given a posted price *p,* the probability of sale is 1 *F* (*p* + u).
Similarly, given an auction with start price *r,* the probability of sale is 1 *F* (*r* + *u* +). So
a given probability of sale q corresponds to a posted price F <sup>1</sup> (1 q) u and an auction
start price F <sup>1</sup> (1 q) u. The di⁄erence is.

$$
\lambda
$$

$$
1-F\left(p+u\right)
$$

$$
1-F\left(r+u+\lambda\right)
$$

$$
F^{-1}\left(1-q\right)-u
$$

$$
F^{-1}(1-q)-u-\lambda
$$

Figure 10 plots the estimated posted price demand curves for 2003 and 2009 (identical to
Figure 8), along with the estimated auction sale curves from the auction sale regression in
equation (4). If the estimates were perfectly consistent with the theoretical model, the posted
price demand curve for year *t* would be an exact upward translation of the auction sale curve.
In practice, the shapes are similar but not identical, so to estimate2003(corresponding to
2003) and2009(corresponding to 2009), we compute the average vertical distance between
the curves across the quantity range where we have nonparametric estimates of both curves.<sup>23</sup>
We nd that2003= 0: 076, and2009= 0: 163. That is, we estimate that an auction in 2003
involved an inconvenience factor equal to roughly eight percent of an items typical price (or
reference value), and that this inconvenience factor doubled between 2003 and 2009.

$$
\lambda_{2003}
$$

$$
\lambda_{2009}
$$

$$
\lambda_{2003}=0.076
$$

$$
\lambda_{2009}=0.163
$$

Next, we estimate changes in *u* by looking at how demand has shifted over time. Here,
a normalization is required. Because consumer decisions are based on the incremental value
*v u,* it is not possible to separately identify *u* from the mean of the *v* distribution. To
proceed, we normalize *u<sub>2003</sub>* = 0. We further assume that *F(* ) remained constant over time.<sup>24</sup>
It follows that to achieve sale probability q in year t required a posted price F <sup>1</sup> (1 q) u<sub>t</sub>.
So the vertical distance between the 2003 and 2009 posted price demand curves is *u* =
*u<sub>2009</sub> u<sub>2003</sub>.* We therefore estimate *u* by computing the average vertical distance between
the estimated demand curves. This yields an estimate of *u* = 0: 144. That is, between 2003
and 2009, the consumer reservation utility increased by around 14% of the reference value

$$
v-u,
$$

$$
u_{2003}=0
$$

$$
F(\cdot)
$$

$$
F^{-1}\left(1-q\right)-u_{t}
$$

$$
\Delta u=
u_{2009}-u_{2003}
$$

$$
\Delta u
$$

$$
\Delta u=0.144
$$

<sup>23</sup>The results we report use an unweighted average of the vertical distance between the two curves. We
repeated the analysis using two sets of weights (one that weights by the reserve prices of auction listings in
the data, and one that uses the empirical distribution of posted prices in the data), and the calibrated values
for the parameters remain essentially the same.

<sup>24</sup>In principle, we only need a known percentile of *F(* ) to have remained constant, but making the stronger
assumption keeps things very simple. Note that if the distribution of consumer valuations remained constant,
the posted price demand curves in Figure 10 would be exact translations. In practice they are similar in
shape, but not identical.

$$
F(\cdot)
$$ for an average item.<sup>25</sup>

The nal step is to evaluate how these changes in and *u* might have a⁄ected seller
incentives. Here we return to the model and use some price theory. For either format
*k* 2fA;Fg, we can think of the seller as choosing to sell with probability *q,* so

$$
q,
$$

$$
k\in\{A,F\}
$$

$$
\Pi_{k}\left(\lambda,u\right)=\operatorname*{m a x}_{q}q\left[p_{k}\left(q;\lambda,u\right)-c\right].
$$

(7)

We can then apply the envelope theorem to look at small changes in
we have
@ @p <u>(q;;u)</u>

or *u.* For *x* 2f;ug,

$$
\lambda
$$

$$
x\in\left\{\lambda,u\right\}
$$

$$
\frac{\partial\Pi_{k}}{\partial x}=q_{k}^{*}\frac{\partial p_{k}\left(q_{k}^{*};\lambda,u\right)}{\partial x},
$$

(8)

where q<sub>k</sub> is the prot-maximizing probability of sale under format

*k.*

$$
q_{k}^{*}
$$

In the posted price case, p<sub>F</sub> (q;;u) = F <sup>1</sup> (1 q)
charge to sell with probability *q.* It follows that

*u* is the posted price a seller must

$$
p_{F}(q;\lambda,u)=F^{-1}(1-q)-u
$$

$$
\frac{\partial\Pi_{F}}{\partial u}=-q_{F}^{*}\qquad\mathrm{and}\qquad\frac{\partial\Pi_{F}}{\partial\lambda}=0.
$$

(9)

Intuitively, a small change of *du* will not a⁄ect the optimal probability of sale, but will force
the seller to lower the price by *du* to o⁄set the reduction in residual buyer value.

In the auction case, to sell with probability q requires a reserve price r = F <sup>1</sup> (1 q) u
. This leads to an expected price p<sub>A</sub> (q;;u) = E [v j v F <sup>1</sup> (1 q)] u. Therefore we
have @ <sub>A</sub>=@ = q<sub>A</sub> and similarly @ <sub>A</sub>=@u = q<sub>A</sub>, where q<sub>A</sub> is the optimal sale probability
for an auction seller.

$$
r=F^{-1}(1-q)-u-
$$

$$
\lambda.
$$

$$
p_{A}\left(q;\lambda,u\right)=\mathbb{E}\left[v\mid v\geq F^{-1}\left(1-q\right)\right]-u-\lambda
$$

$$
\partial\Pi_{A}/\partial\lambda=-q_{A}^{*}
$$

$$
\partial\Pi_{A}/\partial u=-q_{A}^{*}
$$

$$
q_{A}^{*}
$$

We are interested in the di⁄erence in posted price and auction prots. We have shown
that
@ <u>()</u> @ <u>()</u>

$$
\frac{\partial\left(\Pi_{F}-\Pi_{A}\right)}{\partial\lambda}=q_{A}^{*}\mathrm{and}\frac{\partial\left(\Pi_{F}-\Pi_{A}\right)}{\partial u}=q_{A}^{*}-q_{F}^{*}.
$$

(10)

The derivation indicates that a change in, which shifts only the auction demand curve,
will have a bigger e⁄ect than an equivalent change in u, which shifts both demand curves.

$$
\lambda,
$$

$$
u,
$$

<sup>25</sup>Note that the analysis of each year is based on a di⁄erent set of sellers and items, so in order to compare
demand and outcomes across di⁄erent years, we implicitly assume that overall pricing patterns on the internet
remained unchanged (e.g., we assume that markups online did not decline), so that the average posted-price
listings serve as a reasonable online price index.

$$
(\mathrm{e.g.})
$$

---

On the other hand, we have estimated a larger absolute change in *u.*

To sort out these competing e⁄ects, we approximate the e⁄ect of onF <sub>A</sub>, by
q<sub>A</sub>, and the e⁄ect of u by (q<sub>A</sub> q<sub>F</sub>) u. This requires information on q<sub>A</sub> and q<sub>F</sub>. In
2003, the average sale probability in our data was 0: 40 for posted price sales and 0: 48 for
auctions, so for this exercise we assume q<sub>F</sub> = 0: 40 and q<sub>A</sub> = 0: 48:

$$
\Delta\lambda
$$

$$
\Pi_{F}-\Pi_{\textit{A}}
$$

$$
\Delta u
$$

$$
q_{A}^{*}\cdot\Delta\lambda,
$$

$$
\left(q_{A}^{*}-q_{F}^{*}\right)\cdot\Delta u
$$

$$
q_{A}^{*}
$$

$$
q_{F}^{*}
$$

$$
q_{F}^{*}=0.40
$$

$$
q_{A}^{*}=0.48
$$

Table 2 shows the resulting calculation for the e⁄ects of u and on seller incentives.
The calculation suggests that the increase in had more than three times the e⁄ect on the
posted price prot di⁄erential as did the increase in u. If we set q<sub>F</sub> and q<sub>A</sub> using the 2009
sale probabilities, we obtain a somewhat smaller multiple, just under two. But either way
the increase in seems considerably more important.

$$
\lambda
$$

$$
\lambda
$$

$$
u.
$$

$$
q_{F}^{*}
$$

$$
q_{A}^{*}
$$

$$
\lambda
$$

It is also informative to focus on particular product categories, as we did in the prior
section. When we restrict attention to only the most idiosyncratic product categories, we
estimate that2003= 0: 06 and2009= 0: 186. So = 0: 126, while *u* = 0: 109. As a result,
by far the most important factor in these categories in explaining the move toward posted
prices was a fall in the relative demand for auctions. The increase in accounts for well over
80% of the total change in relative prots.

$$
\lambda_{2003}=0.06
$$

$$
\lambda_{2009}=0.186
$$

$$
\Delta\lambda=0.126
$$

$$
\Delta u=0.109
$$

$$
\lambda
$$

We obtain somewhat di⁄erent quantitative conclusions for the commodity categories.
There we estimate2003= 0: 186 and2009= 0: 235. So = 0: 048, while *u* = 0: 153. As
noted above, there appears to be a signicant auction discount in these categories as early
as 2003. As shown in Table 2, the implication is that the increase in and *u* had roughly
similar e⁄ects on the prot di⁄erential between posted prices and auctions. To understand
why the e⁄ects are equivalent despite the increase in u being much larger, recall that a⁄ects
only the auction demand curve, whereas the increase in *u* reduces the protability of both
sale formats.

$$
\lambda_{2003}=0.186
$$

$$
\lambda_{2009}=0.235
$$

$$
\Delta\lambda=0.048
$$

$$
\Delta u=0.153
$$

$$
\lambda
$$

$$
\lambda
$$

### 6.3 Additional Evidence on Buyers

Our analysis has highlighted the role of changing (residual) demand in explaining the shift
toward posted price listings. In this section, we ask whether the change was due to shifts in
the composition of buyers. We rst show, parallel to our earlier analysis of sellers, that there
is considerable heterogeneity in the cross-section of buyers. However, and also parallel to our seller ndings, the time-series changes in demand appear to have taken place within cohorts
of buyers rather than through changes in the composition of buyers over time. Below, we
point out that the cross-sectional heterogeneity in consumers can help to explain why sellers
might want to o⁄er both types of sales mechanisms as a way to target di⁄erent types of
buyers.

As in our earlier classication of sellers, we divide buyers based on their purchases in
a given year. We label buyers who purchase more than 100 items a year as professional
and those who buy less than 5 as occasional, and include an intermediate category as
well. Professional buyers are more likely to buy at auction. In 2003, the auction expenditure
share of these buyers was 95%, compared to 80% for occasional buyers. The corresponding
statistics for 2009 were 69% and 38%. Using the successful sales in the matched listings
sample, we nd that the buyer is 5.4% more likely to be a professional buyer if the item was
listed for sale by auction.<sup>26</sup>

An additional and striking feature of the data is that more active buyers get better deals.
We already have documented the auction discount, so by doing more purchasing at auction,
professional buyers are more likely to experience discounts. Experienced buyers also pay less
conditional on purchasing at auction. To do this, we use the 2009 matched listings data. In
this sample, we nd that professional buyers obtained on average a 20% auction discount
relative to the matched posted price, compared to only 12% for the occasional buyers.<sup>27</sup>

Despite these cross-sectional di⁄erences, however, the shift away from auctions over time
cannot be explained by an increase in occasional relative to professional buyers. The fractions
of occasional and professional buyers on eBay have been relatively stable over time. The
professional buyers account for just over 1% of the buyers, and the occasional buyers for
around 60%. In fact, the purchasing share of professional buyers increased over the period
we study. Professional buyers accounted for 14% of transaction volume in 2003 and 20% in
2009. Instead, the shift toward posted prices has been within buyer groups, when buyers are
stratied by purchasing intensity.

<sup>26</sup>This is based on a linear probability regression (not shown), in which we use all the posted-price and
auction sales and regress an indicator for professional buyer on an auction dummy variable and seller-item
xed e⁄ects.

<sup>27</sup>This estimate is based on regressing (log) price on seller-item xed e⁄ects, an auction dummy and a
categorical variable for buyers types interacted with the auction dummy (not shown).

---

The decline of auctions also cannot be explained by di⁄erences between early cohorts of
online shoppers and later cohorts. Figure 11 shows the purchasing propensities of di⁄erent
buyer cohorts, analogous to our earlier depiction of sellers. As can be seen in the Figure,
buyers in their rst year are more likely than average buyers on the site to buy using a
posted price, but after the rst year, di⁄erent cohorts look very similar, and all cohorts
have trended together toward posted price purchasing. Our interpretation, therefore, is that
the documented shift in item-level demand curves is likely to come from changes in online
attitudes and competition, rather than from changes in the composition of buyers.

## 7 Alternative Hypotheses and Survey Evidence

### 7.1 Alternative Hypotheses

We have provided a variety of evidence about how and why internet auctions declined over
the last decade. In this Section, we briey discuss three factors that did not play a major
role in our analysis, but that potentially might have some explanatory power. The rst is
changes in the eBay platform that might have favored posted price listings. The second is
the possibility that the basic empirical pattern can be explained by gradual seller learning.
The third, which does not directly explain the fall in auction listings, but might help to
explain their continued use, is the idea that sellers might use auctions and posted prices in
combination as a form of price discrimination.

*Changes in the eBay platform.* Our analysis emphasized changes in the marketplace incentives facing sellers. There also have been some changes in eBays platform that may
have favored posted prices, especially beginning in 2008. In February 2008, eBay changed
its search ranking algorithm. Rather than putting the soonest-to-end listing at the top 
a natural strategy for auctions with a xed ending time, but less natural for posted price
listings it implemented a relevance ranking. Then in September 2008, eBay allowed 30 day
posted price listings to be rolled overwith automatic payment of the monthly listing fee.
The mechanical e⁄ects of that change help explain the sharp concurrent rise in active posted
price listings that can be seen in Figure 1. However, given that posted prices already had been on the rise for several years, it probably makes more sense to think of these platform
changes as a response to changes in the market, rather than the impetus for evolution of
sales format.

In addition to its search algorithm, eBay also has changed its fees on multiple occasions
over the last decade. Many of these changes have not had clear implications for the choice
of sales format, and their net e⁄ect is not entirely obvious. To take just one example, eBay
in September 2008 lowered its posted price listing fee and raised the commission rate for
successful sales. Posted price listings increased, despite the fact that in expectation total
fees were slightly higher.<sup>28</sup> More generally, it seems di¢ cult to tell a story in which the
steady decline of auctions in Figure 1 is driven by a series of occasional, discrete changes in
the fee structure, only some of which have favored posted prices.

*Gradual seller learning.* Until the middle of 2002, eBay sellers did not have the option to
use posted price listings, although they could use a hybrid format that allowed buyers to
preempt an auction by purchasing at the buy it nowprice. One hypothesis we have heard
is that once posted prices were introduced, they were from the start the better mechanism,
but it took a long time for sellers to realize this and for posted prices to di⁄use in the market.

Several pieces of evidence go against this hypothesis. First, posted prices are hardly
an unfamiliar technology, so even if there is some stickiness in buyer and seller behavior,
a decade of learning seems like a very long time. Second, our estimates of auction prices
and demand indicate that in 2003, auctions were in fact a very attractive sale format. In
particular, auctions o⁄ered a protable way for sellers to increase sales probability in return
for accepting a modest price discount.

*Price discrimination strategies.* In the previous section, we pointed out that more active
buyers on eBay are more likely to buy at auction compared to occasional buyers. In principle,
this type of buyer heterogeneity might help to explain why sellers might want to o⁄er both
sale formats as a way to cater to di⁄erent types of buyers. We illustrate this in a very simple
<u>extension of the model.</u>

<sup>28</sup>The e⁄ects here are confounded because sellers also gained the opportunity to roll over their listings.
However, the fee changes were di⁄erential across categories, and the increase in posted price listings is not
closely related to the di⁄erential changes in the fees.

---

Imagine that there are two types of buyers: deal shoppers (denoted as type *D*) and
convenience buyers(denoted as type C). They have the same intrinsic value *v* for a given
item, drawn from *F(* ), but di⁄erent (;u). Assume that the convenience shoppers have a
highCso they are not interested in auctions, and a relatively low u<sub>C</sub> that increases their
willingness to pay. On the other hand, deal shoppers have a lowDand, because they are
searching for deals, a relatively high u<sub>D</sub>. Then, provided that u<sub>D</sub> u<sub>C</sub> is su¢ ciently large,
and there are enough convenience shoppers, a seller who lists by posted price will sell to
the convenience shoppers but to few (if any) deal shoppers. If she adds additional auction
listings, she may be able to sell to the deal shoppers, without cannibalizing her existing
market.<sup>29</sup>

$$
F(\cdot)
$$

$$
\left(\lambda,u\right)
$$

$$
u_{C}
$$

$$
\lambda_{C}
$$

$$
\lambda_{D}
$$

$$
u_{D}
$$

$$
u_{D}-u_{C}
$$

One point to note is that allowing for buyer heterogeneity as in this example might
suggest a modication of our calibration exercise, because at least in this example auction
and posted price demand would come from di⁄erent types of buyers, so the lower auction
sales curve could reect the lower willingness-to-pay (higher u) of the deal shoppers as well
as their. Trying to construct richer econometric models of e-commerce that incorporate
di⁄erent forms of heterogeneity across buyers, sellers, and items, and might help rationalize
di⁄erent types of price discrimination would be a worthwhile goal for future research. A
recent paper by Coey et al. (2015) makes a promising start in this direction by positing that
buyers have di⁄erent deadlines for purchasing.

$$
\lambda.
$$

### 7.2 Evidence from a Survey of eBay Sellers

As a way to complement our empirical evidence, we also conducted a small-scale survey of
sellers who have been active on eBay over much of the observation period. We obtained from
eBay contact information for fty sellers who had expressed explicit consent to be approached
and possibly respond to occasional eBay queries. We contacted these sellers in May 2014

<sup>29</sup>In a more general version of this model, we might consider a more continuous distribution of types. In
that case, one would have to take a stand on the extent to which buyers arbitrage between sale formats
when both are o⁄ered at the same time. We do not focus on such a model because based on our estimates
in Section 4.1 it is not clear that arbitrage between sale formats for a given seller/item is playing a very
major role on the eBay marketplace (or else we would have expected to see very di⁄erent pricing results for
contemporaneous vs. non-contemporaneous auction and posted-price sales). One interesting feature of these
models is that they also can rationalize the use of the hybrid auctions used by some sellers on eBay.

---

and o⁄ered a nancial incentive of $50 to answer our survey. Fifteen sellers responded. Of
these, 13 were selling on eBay at least since 2003, one started selling in 2006, and one started
more recently. We discuss the responses here. Details of the survey procedure and a record
of the (de-identied) responses are provided in Appendix E.

The survey responses match many of the patterns reported in the paper. At the time
of the survey, eight respondents were using only posted prices, six were using both posted
prices and auctions, and only one reported using auctions only. Twelve of the fteen sellers
responded Agree or Strongly Agree to the claim that competition on eBay is ercer
today than ten years ago. Similarly, thirteen of fteen sellers agreed that competition across
internet retail platforms had increased indeed, eight of the sellers reported that they sell
today on multiple platforms, while only three of the sellers did so ten years ago.

More directly on the demand for auctions, the sellers generally agreed that the relative
demand for auctions has declined on eBay. To assess this, we asked sellers if they agreed with
the claims that eBay buyers prefer auctions over posted prices today and 10 years ago. When
asked about buyer preferences ten years ago, eleven of the sellers agreed that buyers preferred
auctions (two were neutral and two disagreed). When asked about buyer preferences today,
only ve agreed that buyers prefer auctions (ve were neutral and ve disagreed). We
also asked the sellers more specically about why demand might have changed over time.
Many responses mentioned that todays buyers want speed and convenience and dont enjoy
auctions as much; a few also mentioned the importance of protecting their prot margin.
Some selected quotes are revealing: buyers just want to buy at a good price and be done;
customers dont want to wait for the auction to end, they want immediate gratication;
I think the newness of the auctionhas worn o⁄. People now just want items immediately
at a good price.<sup>30</sup>

Of course, there is a limit to the information contained in a small number of subjective and
not necessarily representative survey responses. Nevertheless, we were encouraged that the
answers provided by the sellers were in line with our empirical results, and our interpretation
of the empirical patterns.

<sup>30</sup>The last seller also commented on the information now available to sellers: Being able to see completed
items on eBay gives you an idea of what they [buyers] will bring so as long as your price is in the average
thats what they want.

---

## 8 Conclusion

The internet provides a rich laboratory for thinking about trade-o⁄s between di⁄erent selling
mechanisms. In this paper, we argued that the choice between auctions and posted prices
can be viewed as a trade-o⁄ between the competitive price discovery o⁄ered by an auction
versus the convenience of a posted price. We provided supporting evidence using rich data
from eBay, and used a simple model of the trade-o⁄ to help explain the dramatic shift on
eBay but also reecting a broader trend in internet retail from auctions to price posting.
Perhaps surprisingly, the shift is not well-explained by changes in the composition of buyers,
sellers, or items. Instead, it can be attributed primarily to a decline in the relative demand
for auctions, operating within item categories and cohorts of buyers. We used the model to
investigate whether the decline in auction demand was driven by increased retail competition
or by a change in preferences toward convenience shopping. A simple calibration exercise
suggests that the latter accounts for the majority of the decline in auctions, especially for
more idiosyncratic item categories.

As emphasized throughout the paper, we purposely adopted a very parsimonious approach to modeling and estimation. An important feature of internet commerce, and eBay
in particular, is the remarkable heterogeneity of sellers and breadth of goods for sale. We
showed at the start that auctions are more appealing for certain goods and sellers, and one
can easily imagine that the specic incentives to use an auction depend on the seller and
product. Our goal in this paper was not to provide a story that ts every seller and product,
but rather to propose a simple theory and model that could shed light on the broad patterns
and trends. Trying to construct richer econometric models of e-commerce that either focus
on specic products, or try to incorporate the requisite heterogeneity across buyers, sellers,
and items would be a worthwhile exercise, and would complement the evidence provided
here.

Our analysis focuses on eBay during the period of 2003 to 2009. While eBay is a very
large marketplace and interesting in its own right, a natural question is whether some of our
ndings are specic to time and place. We view the general trade-o⁄ between auction price
discovery and competition, and posted price convenience, as quite general. The evolution of eBays marketplace is less typical, but it is not unique in online commerce. The online
lending platform Prosper.com initially used an auction process to set interest rates on loans,
but switched in December 2010 to posted rates. Prospers CEO explained the decision by
arguing that posted rates were more e¢ cient and that auctions were too complicated
(Gonsalves, 2010). The online labor market TaskRabbit also initially emphasized an auction
process for setting job payments, before shifting more recently to posted hourly wages (see
e.g. Cullen and Farronato, 2015). The design and study of pricing mechanisms in online
markets is likely to be a fruitful area of research for many years.

## References

Ariely, Dan, and Itamar Simonson (2003). Buying, Bidding, Playing, or Competing?
Value Assessment and Decision Dynamics in Online Auctions.Journal *of Consumer
Psychology* 13, 113-123.

Bajari, Patrick, and Ali Hortasu (2004). Economic Insights from Internet Auctions.
*Journal of Economic Literature* 42(2), 457-486.

Bauner, Christoph (2011). Mechanism Choice and the Buy-It-Now Auction: A Structural
Model of Competing Buyers and Sellers.Working Paper, University of Massachusetts.

Budish, Eric E., and Lisa N. Takeyama (2001). Buy Prices in Online Auctions: Irrationality on The *Internet?Economics Letters* 72, 325-333.

Chen, Jong-Rong, Kong-Pin Chen, Chien-Fu Chou, and Ching-I Huang (2013). A Dynamic Model of Auctions with Buy-It-Now: Theory and Evidence.Journal *of Industrial Economics* 61(2), 393-429.

Coey, Dominic, Brad Larsen, and Brennan Platt (2015). A Theory of Bidding Dynamics
and Deadlines in Online Retail.Mimeo, Stanford University.

Cullen, Zoº, and Chiara Farronato (2015). Outsourcing Tasks Online: Matching Supply
and Demand on Peer-to-Peer Internet Platforms.Mimeo, Harvard Business School.

The Economist (2000). In The Great Web Bazaar.The *Economist.* February 24, 2000.

Einav, Liran, Theresa Kuchler, Jonathan Levin and Neel Sundaresan (2015). Assessing Sales Strategies in Online Markets using Matched Listings. *American Economic
Journal: Microeconomics* 7(2), 215-247.

Elfenbein, Daniel W., Ray Fisman, and Brian Mcmanus (2012). Charity as a Substitute
for Reputation: Evidence from an Online Marketplace. *Review of Economic Studies*
79, 1441-1468.

---

Elfenbein, Daniel W., Ray Fisman, and Brian Mcmanus (2015). Market Structure, Reputation, and the Value of Quality Certication.American *Economic Journal: Microeconomics* 7(4), 83-108.

Gonsalves, Atone (2010). Social Lender Prosper.com Drops Auction Model. *InformationWeek,* December 20, 2010.

Hall, Robert E. (2002). *Digital Dealing: How eMarkets are Transforming the Economy.*
New York: W.W. Norton and Company.

Hammond, Robert G. (2010). Comparing Revenue from Auctions and Posted Prices.
*International Journal of Industrial Organization* 28(1), 1-9.

Hammond, Robert G. (2013). A Structural Model of Competing Sellers: Auctions and
Posted *Prices.European Economic Review* 60, 52-68.

Harriss, Milton, and Robert M. Townsend (1981). Resource Allocation under Asymmetric
*Information.Econometrica* 49(1), 33-64.

Kultti, Klaus (1999). Equivalence of Auctions and Posted Prices.Games *and Economic
Behavior* 27, 106-113.

Lu, Xiaohua, and R. Preston McAfee (1996). The Evolutionary Stability of Auctions over
Bargaining.Games *and Economic Behavior* 15, 228-254.

Lucking-Reiley, David (2000). Auctions on the Internet: Whats Being Auctioned, and
*How?Journal of Industrial Economics* 48(3), 227-252.

Malmendier, Ulrike, and Young Han Lee (2011). The Bidders *Curse.American Economic*
Review.101(2), 749-787.

Myerson, Roger B. (1981). Optimal Auction *Design.Mathematics of Operations Research*
6(1), 58-73.

Riley, John G., and William F. Samuelson (1981). Optimal Auctions. *American Economic Review* 71(3), 381-392.

Surowiecki, James (2011). Going, Going, Gone: Who Killed The Internet Auction?Wired
*Magazine,* May 17, 2011.

Sweeting, Andrew (2012). Dynamic Pricing Behavior in Perishable Goods Markets: Evidence from Secondary Markets for Major League Baseball Tickets.Journal *of Political
Economy* 120(6), 1133-1172.

Wang, Ruqu (1993). Auctions versus Posted-Price Selling. *American Economic Review*
83(4), 838-851.

Zeithammer, Robert, and Pengxuan Liu (2006). When is Auctioning Preferred to Posting
a Fixed Selling Price?Mimeo, University of Chicago.

---

Ziegler, Alexandre, and Edward P. Lazear (2003). The Dominance of Retail Stores.
NBER Working Paper No. 9795.

---

**Figure 1: Auction Share on eBay over Time**

| Category | Share of active listings | Share of revenues |
| --- | --- | --- |
| Jan-03 | 0.96 | 0.91 |
| Jan-04 | 0.92 | 0.84 |
| Jan-05 | 0.89 | 0.81 |
| Jan-06 | 0.85 | 0.78 |
| Jan-07 | 0.78 | 0.72 |
| Jan-08 | 0.74 | 0.66 |
| Jan-09 | 0.34 | 0.51 |
| Jan-10 | 0.26 | 0.46 |
| Jan-11 | 0.21 | 0.51 |
| Jan-12 | 0.19 | 0.47 |

For each month, the figure shows the average daily share of active eBay listings (black) and transaction revenues (gray) based on comparing pure auction listings to
all pure auction and posted price listings. Less common formats, such as hybrid auctions or “best offer,” are not included. The sharp drop in Fall 2008 coincides
with a decision in September 2008 to allow “good till canceled” posted price listings (see Section 7).

---

**Figure 2: Google Search Volume for Online Auctions and Online Prices**

| Category | Online auctions (Search volume index, Google generated) | Online prices (Search volume index, Google generated) |
| --- | --- | --- |
| Jan-04 | 85 | 50 |
| Jan-05 | 60 | 45 |
| Jan-06 | 50 | 35 |
| Jan-07 | 45 | 32 |
| Jan-08 | 35 | 33 |
| Jan-09 | 30 | 35 |
| Jan-10 | 38 | 50 |
| Jan-11 | 30 | 45 |
| Jan-12 | 24 | 40 |

Figure presents results from "Google Trends" for search terms "online auctions" and "online prices." The y‐axis is a Google generated index for the weekly volume
of Google searches for each of the two search terms, which should make the weekly volume figures comparable over time and across the two search terms.

---

**Figure 3: Theory – TheAuction and Posted‐Price Demand Curves**

| Probability of sale | Posted price (p,q) | Auction (p,q) | Auction (r,q) |
| --- | --- | --- | --- |
| 0 | 1 | 0.8 | 0.8 |
| 0.1 | 0.9 | 0.75 | 0.7 |
| 0.2 | 0.8 | 0.7 | 0.6 |
| 0.3 | 0.7 | 0.65 | 0.5 |
| 0.4 | 0.6 | 0.6 | 0.4 |
| 0.5 | 0.5 | 0.55 | 0.3 |
| 0.6 | 0.4 | 0.5 | 0.2 |
| 0.7 | 0.3 | 0.45 | 0.1 |
| 0.8 | 0.2 | 0.4 | 0 |
| 0.9 | 0.1 |  |  |
| 1 | 0 |  |  |

Figure is based on the model of Section 2, assuming that values are drawn from a uniform distribution on [0,1], with u=0 and λ=0.2. The black solid line is the
posted‐price demand curve. The dashed gray line is the auction sale curve, which shows the probability of sale as a function of the auction start price. The solid
gray line is the “auction demand curve,” which plots the probability of sale from a given start price against the expected sale price from that start price.

---

**Figure 4(a): Posted Prices are more Prevalent for “Less Idiosyncratic” Items**

**Using the word "new" in the title to proxy for less idiosyncratic**

| Category | Fraction of "new" listings in category | Fraction of posted price listings |
| --- | --- | --- |
| Collectibles | 0.08 | 0.193 |
| Fan Shop | 0.083 | 0.193 |
| Jewelry | 0.093 | 0.193 |
| Shop | 0.097 | 0.238 |
| Crafts | 0.128 | 0.219 |
| Toys | 0.135 | 0.257 |
| Books | 0.155 | 0.704 |
| Home | 0.193 | 0.493 |
| Phones | 0.222 | 0.656 |
| Clothing | 0.222 | 0.282 |
| Electronics | 0.235 | 0.545 |
| PCs | 0.252 | 0.673 |
| Health | 0.267 | 0.45 |
| Sport | 0.282 | 0.39 |
| Music | 0.387 | 0.583 |
| DVDs | 0.495 | 0.645 |

Figure presents the share of posted price listings in the largest 15 item categories, plotted against the share of category listings that have the word "new" in the
listing title, along with a (listing‐weighted) regression line. The figure is based on all eBay listings in 2009 that were either posted price or pure auction listings.

---

## Figure 4(b): Posted Prices are more Prevalent for “Less Idiosyncratic” Items

**Using duplicate listings to proxy for less idiosyncratic**

| Category | Fraction of "duplicate" listings in category | Fraction of posted price listings |
| --- | --- | --- |
| Collectibles | 0.594 | 0.195 |
| Fan Shop | 0.616 | 0.240 |
| Toys | 0.651 | 0.257 |
| Clothing | 0.703 | 0.282 |
| Books | 0.739 | 0.706 |
| Music | 0.739 | 0.585 |
| Sport | 0.743 | 0.392 |
| Crafts | 0.782 | 0.220 |
| PCs | 0.790 | 0.673 |
| DVDs | 0.790 | 0.649 |
| Electronics | 0.812 | 0.547 |
| Health | 0.814 | 0.453 |
| Home | 0.816 | 0.495 |
| Jewelry | 0.840 | 0.195 |
| Phones | 0.867 | 0.658 |

**Fraction of "duplicate" listings in category**

Figure presents the share of posted price listings in the largest 15 categories, plotted against the share of category listings that have at least one “duplicate” (i.e.
another listing by the same seller with the same title), and a (listing‐weighted) regression line. The figure is based on all eBay listings in 2009 that were either
posted price or pure auction listings.

---

**Figure 5(a): Sale Rate of Posted Price and Auction Listings, by Category**

| Category | Auction sale rate | Posted price sale rate |
| --- | --- | --- |
| Jewelry | 0.322 | 0.334 |
| Clothing | 0.359 | 0.314 |
| Home | 0.385 | 0.369 |
| Music | 0.407 | 0.346 |
| Collectibles | 0.427 | 0.366 |
| Fan Shop | 0.433 | 0.341 |
| Books | 0.442 | 0.343 |
| Phones | 0.454 | 0.386 |
| DVDs | 0.481 | 0.387 |
| PCs | 0.493 | 0.416 |
| Electronics | 0.506 | 0.398 |
| Crafts | 0.508 | 0.368 |
| Sport | 0.551 | 0.362 |
| Health | 0.571 | 0.433 |

Figure is based on the 2009 matched listings sample described in Section 3 andreports the average sale rate in each category, by listing format. For each item in
the sample, we compute the sale rate in each listing format, and then average (unweighted) across all items within each category.

---

**Figure 5(b): Average Sale Price of Posted Price and Auction Listings, by Category**

| Category | Average sale price of auction listings ($) | Average sale price of posted price listings ($) |
| --- | --- | --- |
| Music | 14.0 | 15.5 |
| DVDs | 14.6 | 16.5 |
| Crafts | 15.2 | 17.0 |
| Books | 19.5 | 22.6 |
| Toys | 24.3 | 28.0 |
| Health | 25.2 | 31.2 |
| Jewelry | 25.8 | 31.8 |
| Collectibles | 26.5 | 32.5 |
| Fan Shop | 27.8 | 39.2 |
| Clothing | 29.8 | 35.3 |
| PCs | 42.8 | 50.0 |
| Home | 46.5 | 52.0 |
| Phones | 47.0 | 52.2 |
| Electronics | 58.8 | 66.5 |
| Sport | 60.5 | 70.8 |

Figure is based on the 2009 matched listings sample described in Section 3 and reports the average sale price in each category, by listing format. For each item
(matched set) in the sample, we compute the average sale price in each listing format, and then average (unweighted) across all items within each category.

---

**Figure 6: Posted Price Use, by Seller Cohort**

| Category | 2003 Cohort | 2004 Cohort | 2005 Cohort | 2006 Cohort | 2007 Cohort | 2008 Cohort | 2009 Cohort | Average by year |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2003 | 0.15 |  |  |  |  |  |  | 0.15 |
| 2004 | 0.16 | 0.09 |  |  |  |  |  | 0.145 |
| 2005 | 0.21 | 0.18 | 0.105 |  |  |  |  | 0.19 |
| 2006 |  | 0.26 | 0.22 | 0.14 |  |  |  | 0.235 |
| 2007 | 0.29 | 0.315 |  | 0.25 | 0.16 |  |  | 0.27 |
| 2008 | 0.37 | 0.33 | 0.425 | 0.405 | 0.335 | 0.24 |  | 0.355 |
| 2009 | 0.50 | 0.535 | 0.555 | 0.515 | 0.51 |  |  | 0.48 |

Figure presents the evolution of the annual fraction of eBay sellers’ revenue from posted price listings (out of revenues from posted price and "pure" auction
listings), separately for each cohort of sellers. A seller is assigned to a cohort based on the calendar year in which the seller's first ever sale was made on eBay. The
thick black line presents the overall platform average for each year.

---

**Figure 7(a): Trends in Sale Rate Based on Matched Listings**

| Category | Auction | Posted Price |
| --- | --- | --- |
| 2003 | 0.484 | 0.403 |
| 2005 | 0.417 | 0.373 |
| 2007 | 0.455 | 0.396 |
| 2009 | 0.365 | 0.250 |

Figure is based on the matched listings sample described in Section 3. The lines represent the predicted value from a linear probability regression of a sale
indicator on an indicator that is equal to one for an auction listing and on seller‐item fixed effects. The regression is estimated for each year separately.

---

**Figure 7(b): Trends in The “Auction Discount" Based on Matched Listings**

| Category | Auction Discount (%) | Auction (Log(sale price)) | Posted price (Log(sale price)) |
| --- | --- | --- | --- |
| 2003 | 4.7 | 3.05 | 3.10 |
| 2005 | 13.8 | 2.92 | 3.08 |
| 2007 | 14.4 | 3.20 | 3.34 |
| 2009 | 16.5 | 2.83 | 3.00 |

Figure is based on the matched listings sample described in Section 3. The lines represent the predicted value from a regression of (log) sale price on an indicator
that is equal to one for an auction listing and on seller‐item fixed effects. The regression is estimated for each year separately. The bars represent the estimated
coefficient on the auction indicator (which is the same as the vertical difference between the two lines). Robust standard errors are in parenthesis.

---

**Figure 8(a): Auction and Posted Price Demand Curves in 2003**

| Probability of sale | Auction (Price normalized, conditional on sale) | Posted price (Price normalized, conditional on sale) |
| --- | --- | --- |
| 0.33 |  | 1.175 |
| 0.38 | 1.04 | 1.065 |
| 0.4 | 1.015 | 1.025 |
| 0.45 | 0.955 | 0.935 |
| 0.5 | 0.885 | 0.825 |
| 0.6 | 0.77 |  |
| 0.7 | 0.7 |  |
| 0.725 | 0.675 |  |

Figure is based on the 2003 matched listings sample described in Section 3. The posted price demand curve is based on estimating a linear probability model of a
sale indicator on the posted price and seller‐item fixed effects. The auction demand curve is based on estimating a similar sale equation (sale indicator on start
price and seller‐item fixed effects) and a separate price equation (normalized sale price on start price and seller‐item fixed effects), and combining the estimates to
construct an auction demand curve as described in the text, and shown in Figure 3.

---

**Figure 8(b): Auction and Posted Price Demand Curves in 2009**

| Probability of sale | Auction (Price, normalized, conditional on sale) | Posted price (Price, normalized, conditional on sale) |
| --- | --- | --- |
| 0.2 | 1.06 |  |
| 0.3 | 0.89 | 1.00 |
| 0.4 | 0.78 | 0.89 |
| 0.5 | 0.69 | 0.69 |
| 0.6 | 0.62 |  |
| 0.7 | 0.60 |  |
| 0.8 | 0.62 |  |

Figure is based on the 2009 matched listings sample, and is otherwise identical to Figure 8(a).

---

**Figure 9(a): Listing‐Level Demand Curves for Idiosyncratic Categories**

| Probability of sale | Auction 2003 (Price, normalized, conditional on sale) | Posted price 2003 (Price, normalized, conditional on sale) | Auction 2009 (Price, normalized, conditional on sale) | Posted price 2009 (Price, normalized, conditional on sale) |
| --- | --- | --- | --- | --- |
| 0.2 |  |  | 0.98 |  |
| 0.3 |  | 1.07 | 0.81 | 0.98 |
| 0.4 | 0.96 | 0.91 | 0.74 | 0.79 |
| 0.5 | 0.78 |  | 0.67 |  |
| 0.6 | 0.75 |  | 0.6 |  |
| 0.7 | 0.73 |  | 0.57 |  |
| 0.8 |  |  | 0.55 |  |

Figure is based on the 2003 and 2009 matched listings samples described, restricting estimation to five idiosyncratic categories: Collectibles, Fan Shop, Toys,
Jewelry, and Clothing. It is otherwise identical to Figure 8(a) and Figure 8(b) combined.

---

**Figure 9(b): Listing‐Level Demand Curves for Commodity Categories**

| Probability of sale | Auction 2003 (Price, normalized, conditional on sale) | Posted price 2003 (Price, normalized, conditional on sale) | Auction 2009 (Price, normalized, conditional on sale) | Posted price 2009 (Price, normalized, conditional on sale) |
| --- | --- | --- | --- | --- |
| 0.2 |  |  | 1.07 |  |
| 0.3 |  |  | 0.92 | 1.04 |
| 0.4 | 1.00 |  | 0.79 | 0.94 |
| 0.5 | 0.90 | 0.99 | 0.68 | 0.83 |
| 0.6 | 0.81 |  |  | 0.65 |
| 0.8 | 0.83 |  |  |  |

Figure is based on the 2003 and 2009 matched listings samples, restricting estimation to five commodity categories: Electronics, Computers, DVDs, Health, and
Phones. It is otherwise identical to Figure 8(a) and Figure 8(b) combined.

---

**Figure 10: Calibrating λ and u from Posted‐Price and Auction Sale Curves**

| Probability of Sale | Auction (Start price or Posted price) | Posted price (Start price or Posted price) |
| --- | --- | --- |
| 0.2 | 1.03 |  |
| 0.3 | 0.85 | 1.00 |
| 0.4 | 0.70 | 0.90 |
| 0.5 | 0.57 | 0.69 |

Figure illustrates the way by which we calibrate the values of λ and u, and presents the empirical analog to the theoretical Figure 5. The black lines are the
estimated posted price demand curves in 2003 and 2009 (also shown in Figures 8(a) and 8(b)). The gray lines are the auction sale curves (that is, our estimates –
based on estimating equation (4) – ofthe effect of start price on the probability of sale for auction listings). The vertical distance between the two graphs is an
estimate of λ, and the vertical distance between the two posted price demand curves is Du.

---

**Figure 11: Posted Price Use, by Buyer Cohort**

| Category | 2003 Cohort | 2004 Cohort | 2005 Cohort | 2006 Cohort | 2007 Cohort | 2008 Cohort | 2009 Cohort | Average by year |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2003 | 0.128 |  |  |  |  |  |  | 0.128 |
| 2004 | 0.138 | 0.162 |  |  |  |  |  | 0.148 |
| 2005 |  | 0.170 | 0.202 |  |  |  |  | 0.185 |
| 2006 |  |  | 0.212 | 0.258 |  |  |  | 0.232 |
| 2007 |  |  |  | 0.312 | 0.250 |  |  | 0.270 |
| 2008 |  |  |  |  | 0.330 | 0.412 |  | 0.355 |
| 2009 |  |  |  |  | 0.475 |  | 0.535 | 0.478 |

Figure presents the evolution of the annual fraction of buyers’ expenditure on posted price purchases (out of expenditures on posted price and "pure" auction
purchases), separately for each cohort of buyers. A buyer is assigned to a cohort based on the calendar year in which the buyer’s first ever purchase was made. The
thick black line presents the overall platform average for each year.

---

**Table 1: Summary of Matched Listings Sample**

|  | 2003 |  |  | 2009 |  |  |
| --- | --- | --- | --- | --- | --- | --- |
|  | 23,057 items and 1,168,033 listings of which 64% are auction listings |  |  | 83,685 items and 5,924,448 listings of which 71% are auction listings |  |  |
|  | Mean | 25th pctile | 75th pctile | Mean | 25th pctile | 75th pctile |
| Number of listings | 50.7 | 18 | 50 | 70.8 | 19 | 68 |
| Auction listings | 32.5 | 8 | 29 | 50.0 | 9 | 45 |
| Posted-price listings | 18.2 | 6 | 19 | 20.8 | 6 | 18 |
| Share of auction listings | 0.56 | 0.38 | 0.74 | 0.61 | 0.43 | 0.81 |
| Avg. sale rate for auctions | 0.51 | 0.22 | 0.80 | 0.44 | 0.16 | 0.73 |
| Avg. sale rate for posted prices | 0.44 | 0.20 | 0.67 | 0.37 | 0.17 | 0.50 |
| Diff. in sale rate | 0.07 | -0.10 | 0.23 | 0.08 | -0.12 | 0.25 |
| Avg. sale price (normalized) for auctions | 0.96 | 0.83 | 1.04 | 0.86 | 0.75 | 0.98 |
| Avg. sale price (normalized) for posted prices | 0.97 | 0.97 | 1.00 | 0.98 | 0.97 | 1.00 |
| Diff. in sale price | -0.01 | -0.15 | 0.08 | -0.13 | -0.24 | 0.00 |
| Item reference value (avg. posted price) | 40.3 | 8.2 | 32 | 42.7 | 10.0 | 40.0 |
| Std. dev. of (normalized) auction start prices | 0.25 | 0.14 | 0.34 | 0.19 | 0.09 | 0.27 |
| Std. dev. of (normalized) posted prices | 0.10 | 0.00 | 0.15 | 0.08 | 0.02 | 0.11 |

Table presents summary statistics for the 2003 and 2009 matched listings samples. The unit of observation is a matched set of listings, i.e. a set of listings that
have identical seller, listing title, and calendar year. Notes: (1) The share of auction listings is higher in 2009 because a larger number of the posted price
listings are multi‐unit listings. (2) The posted price sale rate is the share of listings with a sale within seven days. (3) The difference in sale rate and sale price
are auction minus posted price.

---

**Table 2: Calibration Results**

|  | All categories | Idiosyncratic | Commodity |
| --- | --- | --- | --- |
| Panel A. Calibrated values |  |  |  |
| λ2003 | 0.08 | 0.06 | 0.19 |
| u2003 | ---- Normalized to zero ---- |  |  |
| λ2009 | 0.16 | 0.19 | 0.23 |
| u2009 | 0.14 | 0.11 | 0.15 |
| Panel B. Success rates (q*) |  |  |  |
| Posted price success (2003) | 0.40 | 0.34 | 0.49 |
| Auction Success (2003) | 0.48 | 0.38 | 0.56 |
| Posted price success (2009) | 0.25 | 0.25 | 0.29 |
| Auction Success (2009) | 0.37 | 0.31 | 0.41 |

$$
\lambda_{2003}
$$

$$
\mathsf{u}_{2003}
$$

$$
\lambda_{2009}
$$

$$
\mathsf{u}_{2009}
$$

| Panel C. Relative effects of λ and u |  |  |  |
| --- | --- | --- | --- |
| Change in λ | 0.09 | 0.13 | 0.05 |
| Change in u | 0.14 | 0.11 | 0.15 |
| Relative importance of λ vs. u (2003 quantities) | 3.60 | 10.22 | 2.52 |
| Relative importance of λ vs. u (2009 quantities) | 1.92 | 6.11 | 1.12 |

The top panel presents estimates of *u* and λ from the estimated demand curves in 2003 and 2009. The middle panel shows success rates estimated from
the linear probability regression in Section 4.2. The bottom panel derives the relative profit effects due to the calibrated increase in *u* and λ, as explained in
Section 6.2. Specifically, we compute the increase in posted price profit minus auction profit due to λ and also due to *u* and report the ratio in the Table.